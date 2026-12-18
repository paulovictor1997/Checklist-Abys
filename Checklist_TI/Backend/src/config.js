// Configuração do backend lida do .env, com validação na inicialização.
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./env.js";

// Pasta do backend (Checklist_TI/Backend), base para caminhos relativos do .env.
const pastaBackend = fileURLToPath(new URL("..", import.meta.url));

function obrigatoria(nome) {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Variável de ambiente ${nome} não definida. Veja o arquivo .env.example.`);
  }
  return valor;
}

const segredoSessao = obrigatoria("SESSION_SECRET");
if (segredoSessao.length < 32) {
  throw new Error("SESSION_SECRET precisa ter pelo menos 32 caracteres.");
}

export const config = {
  porta: Number(process.env.PORT) || 3333,
  databaseUrl: obrigatoria("DATABASE_URL"),
  portalUrl: (process.env.PORTAL_URL || "http://localhost:5173").replace(/\/+$/, ""),
  segredoSessao,
  cookieSeguro: process.env.COOKIE_SECURE === "true",
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  // Pasta onde as fotos são gravadas (fotos/AAAA/MM/...). Relativo = a partir da pasta do backend.
  pastaFotos: path.resolve(pastaBackend, process.env.FOTOS_DIR || "fotos"),
  smtp: {
    host: process.env.SMTP_HOST || "",
    porta: Number(process.env.SMTP_PORT) || 587,
    seguro: process.env.SMTP_SECURE === "true",
    usuario: process.env.SMTP_USER || "",
    senha: process.env.SMTP_PASS || "",
    remetente: process.env.SMTP_FROM || "Checklist TI <naoresponda@localhost>",
  },
};
