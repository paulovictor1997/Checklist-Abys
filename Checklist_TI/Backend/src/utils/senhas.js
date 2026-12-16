// Geração de senhas temporárias (documentação, seção "Segurança e senhas").
// Usa crypto.randomInt: nunca Math.random para senhas ou tokens.
import crypto from "node:crypto";
import argon2 from "argon2";

// Sem caracteres confusos (0/O, 1/l/I).
const CARACTERES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const VALIDADE_SENHA_TEMPORARIA_MS = 48 * 60 * 60 * 1000;

export function gerarSenhaTemporaria(tamanho = 8) {
  let senha = "";
  for (let i = 0; i < tamanho; i++) {
    senha += CARACTERES[crypto.randomInt(CARACTERES.length)];
  }
  return senha;
}

// Campos de usuário para uma nova senha temporária (cadastro ou "Redefinir senha").
// Retorna a senha em texto, que deve ser mostrada uma única vez ao Administrador.
export async function prepararSenhaTemporaria() {
  const senha = gerarSenhaTemporaria();
  const dados = {
    senhaHash: await argon2.hash(senha),
    senhaTemporaria: true,
    senhaExpiraEm: new Date(Date.now() + VALIDADE_SENHA_TEMPORARIA_MS),
    tentativasErradas: 0,
    bloqueado: false,
  };
  return { senha, dados };
}

export async function definirSenhaTemporaria(prisma, usuarioId) {
  const { senha, dados } = await prepararSenhaTemporaria();
  await prisma.usuario.update({ where: { id: usuarioId }, data: dados });
  return senha;
}
