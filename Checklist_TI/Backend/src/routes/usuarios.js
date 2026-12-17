// Gestão de usuários: somente Administrador. Rotas sob /api/usuarios.
//
// Regras (documentação, "Perfis" e "Usuários"):
//   - Usuários não são apagados, apenas desativados, para manter o histórico.
//   - Só o administrador principal altera a senha, o perfil ou a situação de outros administradores.
//   - O administrador principal não pode ser desativado nem perder o perfil de Administrador.
//   - Ninguém desativa, rebaixa ou redefine a senha de si mesmo por aqui
//     (a própria senha é trocada em /api/auth/alterar-senha).
import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { encerrarSessoesDoUsuario } from "../lib/sessao.js";
import { CAMPOS_PUBLICOS_USUARIO, exigirLogin, exigirPerfil } from "../middlewares/autenticacao.js";
import { registrarAcao } from "../services/registro.js";
import { ErroHttp, conflito, dadosInvalidos, naoEncontrado, proibido } from "../utils/erros.js";
import { prepararSenhaTemporaria } from "../utils/senhas.js";

export const rotasUsuarios = Router();

rotasUsuarios.use(exigirLogin, exigirPerfil("ADMIN"));

const PERFIS = ["ADMIN", "TECNICO", "CONSULTA"];
const NOME_PERFIL = { ADMIN: "Administrador", TECNICO: "Técnico", CONSULTA: "Consulta" };
const REGEX_LOGIN = /^[a-z0-9._-]{3,30}$/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ── Validação dos campos ─────────────────────────────────────────────────────
function validarNome(nome) {
  const valor = typeof nome === "string" ? nome.trim().replace(/\s+/g, " ") : "";
  if (!valor) throw dadosInvalidos("Informe o nome.");
  if (valor.length > 100) throw dadosInvalidos("O nome pode ter no máximo 100 caracteres.");
  return valor;
}

function validarLogin(login) {
  const valor = typeof login === "string" ? login.trim().toLowerCase() : "";
  if (!REGEX_LOGIN.test(valor)) {
    throw dadosInvalidos(
      "O login deve ter de 3 a 30 caracteres, só com letras sem acento, números, ponto, hífen ou sublinhado.",
    );
  }
  return valor;
}

function validarEmail(email) {
  const valor = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!REGEX_EMAIL.test(valor) || valor.length > 254) throw dadosInvalidos("Informe um e-mail válido.");
  return valor;
}

function validarPerfil(perfil) {
  if (!PERFIS.includes(perfil)) throw dadosInvalidos("Perfil inválido. Use ADMIN, TECNICO ou CONSULTA.");
  return perfil;
}

// ── Permissões sobre o usuário-alvo ──────────────────────────────────────────
async function buscarAlvo(id) {
  const alvo = await prisma.usuario.findUnique({ where: { id }, select: CAMPOS_PUBLICOS_USUARIO });
  if (!alvo) throw naoEncontrado("Usuário não encontrado.");
  return alvo;
}

function exigirNaoSiMesmo(ator, alvo, mensagem) {
  if (ator.id === alvo.id) throw proibido(mensagem);
}

function exigirPrincipalSeAlvoAdmin(ator, alvo) {
  if (alvo.perfil === "ADMIN" && alvo.id !== ator.id && !ator.principal) {
    throw proibido("Só o administrador principal pode alterar outro administrador.");
  }
}

// Login ou e-mail repetido: verificado antes e também pelo índice único do banco.
async function verificarDuplicidade({ login, email }, ignorarId = null) {
  const condicoes = [];
  if (login) condicoes.push({ login });
  if (email) condicoes.push({ email });
  if (!condicoes.length) return;
  const existente = await prisma.usuario.findFirst({
    where: { OR: condicoes, ...(ignorarId ? { NOT: { id: ignorarId } } : {}) },
    select: { login: true, email: true },
  });
  if (existente?.login === login) throw conflito("Já existe um usuário com este login.");
  if (existente?.email === email) throw conflito("Já existe um usuário com este e-mail.");
}

// Decisão de 17/12/2026: quem é responsável ou está na equipe de tarefas em aberto
// (A fazer ou Em andamento) não pode ser desativado nem passar para Consulta.
// O Administrador transfere as tarefas (ou tira a pessoa da equipe) antes.
async function exigirSemTarefasEmAberto(alvo, acao) {
  const emAberto = { status: { in: ["A_FAZER", "EM_ANDAMENTO"] } };
  const [comoResponsavel, naEquipe] = await Promise.all([
    prisma.tarefa.count({ where: { ...emAberto, responsavelId: alvo.id } }),
    prisma.tarefa.count({ where: { ...emAberto, equipe: { some: { usuarioId: alvo.id } } } }),
  ]);
  if (comoResponsavel + naEquipe === 0) return;

  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const partes = [];
  if (comoResponsavel) partes.push(`é responsável por ${plural(comoResponsavel, "tarefa em aberto", "tarefas em aberto")}`);
  if (naEquipe) partes.push(`está na equipe de ${plural(naEquipe, "tarefa em aberto", "tarefas em aberto")}`);
  throw new ErroHttp(
    409,
    `${alvo.nome} ${partes.join(" e ")}. ` +
      `Transfira as tarefas para outro responsável e tire a pessoa das equipes antes de ${acao}.`,
    "RESPONSAVEL_COM_TAREFAS",
  );
}

function tratarUnicidade(erro) {
  if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
    throw conflito("Já existe um usuário com este login ou e-mail.");
  }
  throw erro;
}

// ── Listar ───────────────────────────────────────────────────────────────────
rotasUsuarios.get("/", async (_req, res) => {
  const usuarios = await prisma.usuario.findMany({
    select: CAMPOS_PUBLICOS_USUARIO,
    orderBy: [{ ativo: "desc" }, { nome: "asc" }],
  });
  res.json({ usuarios });
});

// ── Detalhe ──────────────────────────────────────────────────────────────────
rotasUsuarios.get("/:id", async (req, res) => {
  res.json({ usuario: await buscarAlvo(req.params.id) });
});

// ── Cadastrar (o sistema gera a senha temporária) ────────────────────────────
rotasUsuarios.post("/", async (req, res) => {
  const dados = {
    nome: validarNome(req.body?.nome),
    login: validarLogin(req.body?.login),
    email: validarEmail(req.body?.email),
    perfil: validarPerfil(req.body?.perfil),
  };
  await verificarDuplicidade(dados);

  const { senha, dados: dadosSenha } = await prepararSenhaTemporaria();
  const usuario = await prisma
    .$transaction(async (tx) => {
      const criado = await tx.usuario.create({
        data: { ...dados, ...dadosSenha },
        select: CAMPOS_PUBLICOS_USUARIO,
      });
      await registrarAcao(
        {
          acao: "USUARIO_CRIADO",
          descricao: `Usuário "${criado.login}" cadastrado com perfil ${NOME_PERFIL[criado.perfil]}.`,
          usuarioId: req.usuario.id,
          alvoTipo: "Usuario",
          alvoId: criado.id,
        },
        tx,
      );
      return criado;
    })
    .catch(tratarUnicidade);

  // A senha temporária vai só nesta resposta: o Administrador a vê uma única vez.
  res.status(201).json({ usuario, senhaTemporaria: senha });
});

// ── Editar nome, e-mail e perfil ─────────────────────────────────────────────
rotasUsuarios.patch("/:id", async (req, res) => {
  const ator = req.usuario;
  const alvo = await buscarAlvo(req.params.id);
  exigirPrincipalSeAlvoAdmin(ator, alvo);

  const dados = {};
  if (req.body?.nome !== undefined) dados.nome = validarNome(req.body.nome);
  if (req.body?.email !== undefined) dados.email = validarEmail(req.body.email);
  if (req.body?.perfil !== undefined) dados.perfil = validarPerfil(req.body.perfil);

  // Só o que mudou de fato.
  for (const campo of Object.keys(dados)) {
    if (dados[campo] === alvo[campo]) delete dados[campo];
  }
  if (!Object.keys(dados).length) return res.json({ usuario: alvo });

  if (dados.perfil) {
    exigirNaoSiMesmo(ator, alvo, "Você não pode alterar o seu próprio perfil.");
    if (alvo.principal) throw proibido("O administrador principal precisa continuar com o perfil de Administrador.");
    if (dados.perfil === "CONSULTA") await exigirSemTarefasEmAberto(alvo, "mudar o perfil para Consulta");
  }
  if (dados.email) await verificarDuplicidade({ email: dados.email }, alvo.id);

  const mudancas = [];
  if (dados.nome) mudancas.push(`nome para "${dados.nome}"`);
  if (dados.email) mudancas.push(`e-mail para ${dados.email}`);
  if (dados.perfil) mudancas.push(`perfil de ${NOME_PERFIL[alvo.perfil]} para ${NOME_PERFIL[dados.perfil]}`);

  const usuario = await prisma
    .$transaction(async (tx) => {
      const atualizado = await tx.usuario.update({
        where: { id: alvo.id },
        data: dados,
        select: CAMPOS_PUBLICOS_USUARIO,
      });
      await registrarAcao(
        {
          acao: dados.perfil ? "USUARIO_PERFIL_ALTERADO" : "USUARIO_EDITADO",
          descricao: `Usuário "${alvo.login}": ${mudancas.join(", ")}.`,
          usuarioId: ator.id,
          alvoTipo: "Usuario",
          alvoId: alvo.id,
        },
        tx,
      );
      return atualizado;
    })
    .catch(tratarUnicidade);

  res.json({ usuario });
});

// ── Redefinir senha (gera nova senha temporária) ─────────────────────────────
rotasUsuarios.post("/:id/redefinir-senha", async (req, res) => {
  const ator = req.usuario;
  const alvo = await buscarAlvo(req.params.id);
  exigirNaoSiMesmo(ator, alvo, 'Para trocar a sua própria senha, use "Alterar minha senha".');
  exigirPrincipalSeAlvoAdmin(ator, alvo);
  if (!alvo.ativo) throw dadosInvalidos("Reative o usuário antes de redefinir a senha.");

  const { senha, dados } = await prepararSenhaTemporaria();
  const usuario = await prisma.$transaction(async (tx) => {
    const atualizado = await tx.usuario.update({
      where: { id: alvo.id },
      data: dados, // também zera as tentativas e desbloqueia
      select: CAMPOS_PUBLICOS_USUARIO,
    });
    await registrarAcao(
      {
        acao: "USUARIO_SENHA_REDEFINIDA",
        descricao: `Senha de "${alvo.login}" redefinida (nova senha temporária gerada).`,
        usuarioId: ator.id,
        alvoTipo: "Usuario",
        alvoId: alvo.id,
      },
      tx,
    );
    return atualizado;
  });
  // A senha antiga deixou de valer: encerra as sessões abertas com ela.
  await encerrarSessoesDoUsuario(alvo.id);

  res.json({ usuario, senhaTemporaria: senha });
});

// ── Desbloquear, desativar e reativar ────────────────────────────────────────
function rotaDeSituacao(caminho, { validar, dados, acao, descricao, encerrarSessoes = false }) {
  rotasUsuarios.post(caminho, async (req, res) => {
    const ator = req.usuario;
    const alvo = await buscarAlvo(req.params.id);
    exigirPrincipalSeAlvoAdmin(ator, alvo);
    await validar(ator, alvo);

    const usuario = await prisma.$transaction(async (tx) => {
      const atualizado = await tx.usuario.update({
        where: { id: alvo.id },
        data: dados,
        select: CAMPOS_PUBLICOS_USUARIO,
      });
      await registrarAcao(
        { acao, descricao: descricao(alvo), usuarioId: ator.id, alvoTipo: "Usuario", alvoId: alvo.id },
        tx,
      );
      return atualizado;
    });
    if (encerrarSessoes) await encerrarSessoesDoUsuario(alvo.id);

    res.json({ usuario });
  });
}

rotaDeSituacao("/:id/desbloquear", {
  validar: (_ator, alvo) => {
    if (!alvo.bloqueado) throw dadosInvalidos("Este usuário não está bloqueado.");
  },
  dados: { bloqueado: false, tentativasErradas: 0 },
  acao: "USUARIO_DESBLOQUEADO",
  descricao: (alvo) => `Usuário "${alvo.login}" desbloqueado.`,
});

rotaDeSituacao("/:id/desativar", {
  validar: async (ator, alvo) => {
    exigirNaoSiMesmo(ator, alvo, "Você não pode desativar o seu próprio usuário.");
    if (alvo.principal) throw proibido("O administrador principal não pode ser desativado.");
    if (!alvo.ativo) throw dadosInvalidos("Este usuário já está desativado.");
    await exigirSemTarefasEmAberto(alvo, "desativar o usuário");
  },
  dados: { ativo: false },
  acao: "USUARIO_DESATIVADO",
  descricao: (alvo) => `Usuário "${alvo.login}" desativado.`,
  // Documentação: ao desativar um usuário, o backend apaga as sessões dele na hora.
  encerrarSessoes: true,
});

rotaDeSituacao("/:id/reativar", {
  validar: (_ator, alvo) => {
    if (alvo.ativo) throw dadosInvalidos("Este usuário já está ativo.");
  },
  dados: { ativo: true },
  acao: "USUARIO_REATIVADO",
  descricao: (alvo) => `Usuário "${alvo.login}" reativado.`,
});
