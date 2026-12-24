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

export async function exigirLoginParcial(req, _res, next) {
  const usuario = await carregarUsuario(req);
  if (!usuario) throw naoAutenticado();
  req.usuario = usuario;
  next();
}

export async function exigirLogin(req, res, next) {
  await exigirLoginParcial(req, res, () => {});
  if (req.session.trocarSenha) {
    throw new ErroHttp(403, "Crie a sua senha definitiva para continuar.", "TROCA_DE_SENHA_OBRIGATORIA");
  }
  next();
}

export function exigirPerfil(...perfis) {
  return (req, _res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) throw proibido();
    next();
  };
}
