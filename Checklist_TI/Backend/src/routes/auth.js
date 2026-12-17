// Autenticação: login, sair, senha definitiva, alterar a própria senha e recuperação por e-mail.
// Rotas sob /api/auth.
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { config } from "../config.js";
import { enviarEmailRecuperacao } from "../lib/email.js";
import {
  NOME_COOKIE,
  destruirSessao,
  encerrarSessoesDoUsuario,
  regenerarSessao,
  salvarSessao,
} from "../lib/sessao.js";
import { exigirLogin, exigirLoginParcial } from "../middlewares/autenticacao.js";
import { limiteAlterarSenha, limiteEsqueciSenha, limiteLogin, limiteToken } from "../middlewares/limites.js";
import { registrarAcao } from "../services/registro.js";
import { ErroHttp, dadosInvalidos } from "../utils/erros.js";
import {
  VALIDADE_TOKEN_RECUPERACAO_MS,
  conferirSenha,
  conferirSenhaFalsa,
  gerarHashSenha,
  gerarTokenRecuperacao,
  hashToken,
  validarNovaSenha,
} from "../utils/senhas.js";

export const rotasAuth = Router();

const MAXIMO_TENTATIVAS = 5;
const MENSAGEM_LOGIN_INVALIDO = "Usuário ou senha inválidos.";
const MENSAGEM_BLOQUEADO = "Usuário bloqueado por excesso de tentativas. Procure um administrador.";
const MENSAGEM_RECUPERACAO = "Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.";

const texto = (valor) => (typeof valor === "string" ? valor.trim() : "");

function respostaUsuario(usuario, req) {
  const { senhaHash, tentativasErradas, ...publico } = usuario;
  return { usuario: publico, trocarSenha: Boolean(req.session.trocarSenha) };
}

// ── Login ────────────────────────────────────────────────────────────────────
rotasAuth.post("/login", limiteLogin, async (req, res) => {
  const login = texto(req.body?.login).toLowerCase();
  const senha = typeof req.body?.senha === "string" ? req.body.senha : "";
  if (!login || !senha) throw dadosInvalidos("Informe o usuário e a senha.");

  const usuario = await prisma.usuario.findUnique({ where: { login } });

  // Login inexistente ou usuário desativado: mesma mensagem e mesmo tempo de uma senha errada.
  if (!usuario || !usuario.ativo) {
    await conferirSenhaFalsa(senha);
    throw new ErroHttp(401, MENSAGEM_LOGIN_INVALIDO, "LOGIN_INVALIDO");
  }

  if (usuario.bloqueado) throw new ErroHttp(423, MENSAGEM_BLOQUEADO, "USUARIO_BLOQUEADO");

  if (!(await conferirSenha(usuario.senhaHash, senha))) {
    const { tentativasErradas } = await prisma.usuario.update({
      where: { id: usuario.id },
      data: { tentativasErradas: { increment: 1 } },
      select: { tentativasErradas: true },
    });

    if (tentativasErradas >= MAXIMO_TENTATIVAS) {
      // updateMany com bloqueado: false garante um único registro mesmo com tentativas simultâneas.
      const { count } = await prisma.usuario.updateMany({
        where: { id: usuario.id, bloqueado: false },
        data: { bloqueado: true },
      });
      if (count === 1) {
        await registrarAcao({
          acao: "USUARIO_BLOQUEADO",
          descricao: `Usuário "${usuario.login}" bloqueado após ${MAXIMO_TENTATIVAS} tentativas de senha erradas.`,
          usuarioId: usuario.id,
          alvoTipo: "Usuario",
          alvoId: usuario.id,
        });
      }
      throw new ErroHttp(423, MENSAGEM_BLOQUEADO, "USUARIO_BLOQUEADO");
    }
    throw new ErroHttp(401, MENSAGEM_LOGIN_INVALIDO, "LOGIN_INVALIDO");
  }

  if (usuario.senhaTemporaria && (!usuario.senhaExpiraEm || usuario.senhaExpiraEm <= new Date())) {
    throw new ErroHttp(
      401,
      "A sua senha temporária expirou ou já foi usada. Peça a um administrador uma nova senha.",
      "SENHA_TEMPORARIA_EXPIRADA",
    );
  }

  // Senha temporária vale um único acesso: ela expira agora, e a sessão aberta
  // só permite criar a senha definitiva.
  await prisma.usuario.update({
    where: { id: usuario.id },
    data: {
      tentativasErradas: 0,
      ...(usuario.senhaTemporaria ? { senhaExpiraEm: new Date() } : {}),
    },
  });

  // Nova sessão a cada login (evita fixação de sessão).
  await regenerarSessao(req);
  req.session.usuarioId = usuario.id;
  req.session.trocarSenha = usuario.senhaTemporaria;
  await salvarSessao(req);

  await registrarAcao({
    acao: "LOGIN",
    descricao: usuario.senhaTemporaria
      ? `Login de "${usuario.login}" com senha temporária.`
      : `Login de "${usuario.login}".`,
    usuarioId: usuario.id,
  });

  res.json(respostaUsuario(usuario, req));
});

// ── Sair ─────────────────────────────────────────────────────────────────────
rotasAuth.post("/logout", async (req, res) => {
  if (req.session) await destruirSessao(req);
  res.clearCookie(NOME_COOKIE);
  res.status(204).end();
});

// ── Quem sou eu ──────────────────────────────────────────────────────────────
rotasAuth.get("/me", exigirLoginParcial, (req, res) => {
  res.json(respostaUsuario(req.usuario, req));
});

// ── Senha definitiva (depois de entrar com a senha temporária) ───────────────
rotasAuth.post("/nova-senha", exigirLoginParcial, async (req, res) => {
  if (!req.session.trocarSenha) {
    throw new ErroHttp(400, "A sua senha já é definitiva. Use \"Alterar minha senha\".", "TROCA_NAO_PENDENTE");
  }
  const { novaSenha, confirmacao } = req.body ?? {};
  validarNovaSenha({ novaSenha, confirmacao, login: req.usuario.login });

  const { senhaHash } = await prisma.usuario.findUnique({
    where: { id: req.usuario.id },
    select: { senhaHash: true },
  });
  if (await conferirSenha(senhaHash, novaSenha)) {
    throw dadosInvalidos("A nova senha não pode ser igual à senha temporária.");
  }

  await prisma.usuario.update({
    where: { id: req.usuario.id },
    data: { senhaHash: await gerarHashSenha(novaSenha), senhaTemporaria: false, senhaExpiraEm: null },
  });
  await encerrarSessoesDoUsuario(req.usuario.id, req.sessionID);
  req.session.trocarSenha = false;
  await salvarSessao(req);

  await registrarAcao({
    acao: "SENHA_DEFINITIVA_CRIADA",
    descricao: `"${req.usuario.login}" criou a senha definitiva.`,
    usuarioId: req.usuario.id,
    alvoTipo: "Usuario",
    alvoId: req.usuario.id,
  });

  res.json(respostaUsuario({ ...req.usuario, senhaTemporaria: false, senhaExpiraEm: null }, req));
});

// ── Alterar a própria senha (usuário logado) ─────────────────────────────────
rotasAuth.post("/alterar-senha", limiteAlterarSenha, exigirLogin, async (req, res) => {
  const { senhaAtual, novaSenha, confirmacao } = req.body ?? {};
  if (typeof senhaAtual !== "string" || !senhaAtual) throw dadosInvalidos("Informe a senha atual.");
  validarNovaSenha({ novaSenha, confirmacao, login: req.usuario.login });

  const { senhaHash } = await prisma.usuario.findUnique({
    where: { id: req.usuario.id },
    select: { senhaHash: true },
  });
  if (!(await conferirSenha(senhaHash, senhaAtual))) {
    throw new ErroHttp(400, "A senha atual está incorreta.", "SENHA_ATUAL_INCORRETA");
  }
  if (novaSenha === senhaAtual) throw dadosInvalidos("A nova senha precisa ser diferente da atual.");

  await prisma.usuario.update({
    where: { id: req.usuario.id },
    data: { senhaHash: await gerarHashSenha(novaSenha) },
  });
  // Mantém esta sessão e encerra as abertas em outros computadores.
  await encerrarSessoesDoUsuario(req.usuario.id, req.sessionID);

  await registrarAcao({
    acao: "SENHA_ALTERADA",
    descricao: `"${req.usuario.login}" alterou a própria senha.`,
    usuarioId: req.usuario.id,
    alvoTipo: "Usuario",
    alvoId: req.usuario.id,
  });

  res.status(204).end();
});

// ── Recuperação por e-mail: pedido do link ───────────────────────────────────
rotasAuth.post("/esqueci-senha", limiteEsqueciSenha, async (req, res) => {
  const email = texto(req.body?.email).toLowerCase();
  if (!email) throw dadosInvalidos("Informe o e-mail.");

  const usuario = await prisma.usuario.findUnique({ where: { email } });

  if (usuario?.ativo) {
    const { token, tokenHash } = gerarTokenRecuperacao();
    await prisma.$transaction([
      // Um link novo invalida os anteriores que ainda não foram usados.
      prisma.tokenRecuperacao.updateMany({
        where: { usuarioId: usuario.id, usadoEm: null },
        data: { usadoEm: new Date() },
      }),
      prisma.tokenRecuperacao.create({
        data: {
          usuarioId: usuario.id,
          tokenHash,
          expiraEm: new Date(Date.now() + VALIDADE_TOKEN_RECUPERACAO_MS),
        },
      }),
    ]);

    const link = `${config.portalUrl}/redefinir-senha?token=${token}`;
    // Envio sem esperar a resposta do servidor de e-mail: assim o tempo de resposta
    // não revela se o e-mail existe. Falhas vão para o log do backend.
    enviarEmailRecuperacao({ para: usuario.email, nome: usuario.nome, link }).catch((erro) =>
      console.error(`Falha ao enviar o e-mail de recuperação para o usuário ${usuario.login}:`, erro.message),
    );
  }

  // Sempre a mesma resposta, para não revelar quais e-mails estão cadastrados.
  res.json({ mensagem: MENSAGEM_RECUPERACAO });
});

// Busca um token válido (não usado, no prazo e de usuário ativo).
async function buscarTokenValido(token) {
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return null;
  const registro = await prisma.tokenRecuperacao.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { usuario: true },
  });
  if (!registro || registro.usadoEm || registro.expiraEm <= new Date() || !registro.usuario.ativo) return null;
  return registro;
}

const linkInvalido = () =>
  new ErroHttp(400, "Este link é inválido, expirou ou já foi usado. Peça um novo link.", "LINK_INVALIDO");

// ── Recuperação por e-mail: conferir o link antes de mostrar o formulário ────
rotasAuth.get("/redefinir-senha/validar", limiteToken, async (req, res) => {
  if (!(await buscarTokenValido(req.query.token))) throw linkInvalido();
  res.json({ valido: true });
});

// ── Recuperação por e-mail: criar a nova senha ───────────────────────────────
rotasAuth.post("/redefinir-senha", limiteToken, async (req, res) => {
  const { token, novaSenha, confirmacao } = req.body ?? {};
  const registro = await buscarTokenValido(token);
  if (!registro) throw linkInvalido();

  const { usuario } = registro;
  validarNovaSenha({ novaSenha, confirmacao, login: usuario.login });
  if (usuario.senhaTemporaria && (await conferirSenha(usuario.senhaHash, novaSenha))) {
    throw dadosInvalidos("A nova senha não pode ser igual à senha temporária.");
  }

  const novoHash = await gerarHashSenha(novaSenha);
  await prisma.$transaction(async (tx) => {
    // Marca o token como usado só se ninguém o usou no meio tempo.
    const { count } = await tx.tokenRecuperacao.updateMany({
      where: { id: registro.id, usadoEm: null },
      data: { usadoEm: new Date() },
    });
    if (count !== 1) throw linkInvalido();

    // O bloqueio por tentativas continua: só um administrador desbloqueia.
    await tx.usuario.update({
      where: { id: usuario.id },
      data: { senhaHash: novoHash, senhaTemporaria: false, senhaExpiraEm: null, tentativasErradas: 0 },
    });
    await registrarAcao(
      {
        acao: "SENHA_REDEFINIDA_POR_EMAIL",
        descricao: `"${usuario.login}" criou uma nova senha pelo link de recuperação.`,
        usuarioId: usuario.id,
        alvoTipo: "Usuario",
        alvoId: usuario.id,
      },
      tx,
    );
  });

  await encerrarSessoesDoUsuario(usuario.id);

  res.json({
    mensagem: usuario.bloqueado
      ? "Senha criada. O seu usuário está bloqueado: procure um administrador para desbloquear."
      : "Senha criada. Entre com a nova senha.",
  });
});
