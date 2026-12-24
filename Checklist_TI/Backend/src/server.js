import fs from "node:fs/promises";
import { app } from "./app.js";
import { config } from "./config.js";
import { smtpConfigurado } from "./lib/email.js";
import { prisma } from "./lib/prisma.js";
import { fecharPoolSessao } from "./lib/sessao.js";

try {
  await fs.mkdir(config.pastaFotos, { recursive: true });
  await fs.access(config.pastaFotos, fs.constants.W_OK);
} catch (erro) {
  console.error(`Não foi possível usar a pasta de fotos (${config.pastaFotos}). Confira FOTOS_DIR no .env.`);
  console.error(erro.message);
  process.exit(1);
}

const servidor = app.listen(config.porta, (erro) => {
  if (erro) {
    console.error(
      erro.code === "EADDRINUSE"
        ? `A porta ${config.porta} já está em uso. Feche o outro processo ou mude PORT no .env.`
        : erro,
    );
    process.exit(1);
  }
  console.log(`Checklist TI: API rodando em http://localhost:${config.porta}/api`);
  console.log(`Fotos gravadas em: ${config.pastaFotos}`);
  if (!smtpConfigurado) {
    console.log("SMTP não configurado: os e-mails de recuperação serão mostrados neste console.");
  }
});

async function encerrar(sinal) {
  console.log(`\n${sinal} recebido. Encerrando...`);
  servidor.close(async () => {
    await Promise.allSettled([prisma.$disconnect(), fecharPoolSessao()]);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => encerrar("SIGINT"));
process.on("SIGTERM", () => encerrar("SIGTERM"));
