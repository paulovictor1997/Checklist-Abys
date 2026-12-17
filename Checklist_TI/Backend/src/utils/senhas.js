// Senhas e tokens (documentação, seção "Segurança e senhas").
// Usa crypto do Node: nunca Math.random para senhas ou tokens.
// Nenhuma senha em texto vai para o banco, para os logs ou para o registro de ações.
import crypto from "node:crypto";
import argon2 from "argon2";
import { dadosInvalidos } from "./erros.js";

// Sem caracteres confusos (0/O, 1/l/I).
const CARACTERES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const VALIDADE_SENHA_TEMPORARIA_MS = 48 * 60 * 60 * 1000;
export const VALIDADE_TOKEN_RECUPERACAO_MS = 30 * 60 * 1000;

export const TAMANHO_MINIMO_SENHA = 8;
// Limite superior para ninguém enviar um texto enorme só para ocupar o argon2.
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

// Hash fixo usado quando o login não existe, para a resposta levar o mesmo tempo
// de uma senha errada e não revelar quais logins existem.
let hashFalso;
export async function conferirSenhaFalsa(senha) {
  hashFalso ??= await argon2.hash(crypto.randomBytes(16).toString("hex"));
  await conferirSenha(hashFalso, senha);
  return false;
}

// Campos de usuário para uma nova senha temporária (cadastro ou "Redefinir senha").
// Retorna a senha em texto, que deve ser mostrada uma única vez ao Administrador.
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

// Regras da senha definitiva: mínimo de 8 caracteres, diferente do login,
// digitada duas vezes. A comparação com a senha anterior/temporária é feita
// por quem chama, porque depende do hash guardado no banco.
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

// Token de recuperação: 32 bytes aleatórios. Só o hash SHA-256 vai para o banco.
export function gerarTokenRecuperacao() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
