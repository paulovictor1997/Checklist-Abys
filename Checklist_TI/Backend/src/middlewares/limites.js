import { rateLimit } from "express-rate-limit";

const QUINZE_MINUTOS_MS = 15 * 60 * 1000;

function limite(maximo, mensagem, opcoes = {}) {
  return rateLimit({
    windowMs: QUINZE_MINUTOS_MS,
    limit: maximo,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { erro: mensagem, codigo: "MUITAS_TENTATIVAS" },
    ...opcoes,
  });
}

export const limiteLogin = limite(20, "Muitas tentativas de login deste computador. Aguarde 15 minutos.", {
  skipSuccessfulRequests: true,
});

export const limiteEsqueciSenha = limite(5, "Muitos pedidos de recuperação deste computador. Aguarde 15 minutos.");

export const limiteToken = limite(20, "Muitas tentativas com links de recuperação. Aguarde 15 minutos.");

export const limiteAlterarSenha = limite(10, "Muitas tentativas de troca de senha. Aguarde 15 minutos.");
