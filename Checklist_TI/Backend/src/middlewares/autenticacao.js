// Autenticação e permissões por perfil, validadas no backend.
//
// A cada requisição o usuário é recarregado do banco: assim, mudar o perfil vale na hora,
// e um usuário desativado perde o acesso mesmo que ainda tenha um cookie válido.
import { prisma } from "../lib/prisma.js";
import { destruirSessao } from "../lib/sessao.js";
import { naoAutenticado, proibido, ErroHttp } from "../utils/erros.js";

export const CAMPOS_PUBLICOS_USUARIO = {
  id: true,
  nome: true,
  login: true,
  email: true,
  perfil: true,
  principal: true,
  senhaTemporaria: true,
  senhaExpiraEm: true,
  bloqueado: true,
  ativo: true,
  criadoEm: true,
};

async function carregarUsuario(req) {
  const usuarioId = req.session?.usuarioId;
  if (!usuarioId) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: CAMPOS_PUBLICOS_USUARIO,
  });
  if (!usuario || !usuario.ativo) {
    await destruirSessao(req);
    return null;
  }
  return usuario;
}

// Exige login, mas aceita a sessão de quem ainda precisa criar a senha definitiva.
// Usado só nas rotas de "quem sou eu", sair e criar nova senha.
export async function exigirLoginParcial(req, _res, next) {
  const usuario = await carregarUsuario(req);
  if (!usuario) throw naoAutenticado();
  req.usuario = usuario;
  next();
}

// Exige login completo: quem entrou com senha temporária só passa depois de criar a definitiva.
export async function exigirLogin(req, res, next) {
  await exigirLoginParcial(req, res, () => {});
  if (req.session.trocarSenha) {
    throw new ErroHttp(403, "Crie a sua senha definitiva para continuar.", "TROCA_DE_SENHA_OBRIGATORIA");
  }
  next();
}

// Uso: router.post("/", exigirLogin, exigirPerfil("ADMIN", "TECNICO"), ...)
export function exigirPerfil(...perfis) {
  return (req, _res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) throw proibido();
    next();
  };
}
