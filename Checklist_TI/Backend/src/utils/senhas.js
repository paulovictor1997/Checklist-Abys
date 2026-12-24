import crypto from "node:crypto";
import argon2 from "argon2";
import { dadosInvalidos } from "./erros.js";

const CARACTERES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const VALIDADE_SENHA_TEMPORARIA_MS = 48 * 60 * 60 * 1000;
export const VALIDADE_TOKEN_RECUPERACAO_MS = 30 * 60 * 1000;

export const TAMANHO_MINIMO_SENHA = 8;
const TAMANHO_MAXIMO_SENHA = 128;

export function gerarSenhaTemporaria(tamanho = 8) {
  let senha = "";
  for (let i = 0; i < tamanho; i++) {
    senha += CARACTERES[crypto.randomInt(CARACTERES.length)];
  }
  return senha;
}

export function gerarHashSenha(senha) {
  return argon2.hash(senha);
}

export async function conferirSenha(senhaHash, senha) {
  try {
    return await argon2.verify(senhaHash, senha);
  } catch {
    return false;
  }
}

let hashFalso;
export async function conferirSenhaFalsa(senha) {
  hashFalso ??= await argon2.hash(crypto.randomBytes(16).toString("hex"));
  await conferirSenha(hashFalso, senha);
  return false;
}

export async function prepararSenhaTemporaria() {
  const senha = gerarSenhaTemporaria();
  const dados = {
    senhaHash: await gerarHashSenha(senha),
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

export function validarNovaSenha({ novaSenha, confirmacao, login }) {
  if (typeof novaSenha !== "string" || typeof confirmacao !== "string") {
    throw dadosInvalidos("Informe a nova senha e a confirmação.");
  }
  if (novaSenha.length < TAMANHO_MINIMO_SENHA) {
    throw dadosInvalidos(`A nova senha precisa ter no mínimo ${TAMANHO_MINIMO_SENHA} caracteres.`);
  }
  if (novaSenha.length > TAMANHO_MAXIMO_SENHA) {
    throw dadosInvalidos(`A nova senha pode ter no máximo ${TAMANHO_MAXIMO_SENHA} caracteres.`);
  }
  if (novaSenha !== confirmacao) {
    throw dadosInvalidos("A confirmação não é igual à nova senha.");
  }
  if (login && novaSenha.toLowerCase() === login.toLowerCase()) {
    throw dadosInvalidos("A nova senha não pode ser igual ao login.");
  }
}

export function gerarTokenRecuperacao() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
