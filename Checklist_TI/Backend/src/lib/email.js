// Envio de e-mail com Nodemailer.
// Enquanto o SMTP não estiver configurado (SMTP_HOST vazio no .env), a mensagem
// é mostrada no console do backend, para o fluxo poder ser testado sem servidor de e-mail.
import nodemailer from "nodemailer";
import { config } from "../config.js";

const { smtp } = config;

const transporte = smtp.host
  ? nodemailer.createTransport({
      host: smtp.host,
      port: smtp.porta,
      secure: smtp.seguro,
      auth: smtp.usuario ? { user: smtp.usuario, pass: smtp.senha } : undefined,
    })
  : null;

export const smtpConfigurado = Boolean(transporte);

export async function enviarEmail({ para, assunto, texto, html }) {
  if (!transporte) {
    console.log(
      [
        "",
        "──────── E-mail (SMTP não configurado: mostrado só no console) ────────",
        `Para: ${para}`,
        `Assunto: ${assunto}`,
        "",
        texto,
        "───────────────────────────────────────────────────────────────────────",
        "",
      ].join("\n"),
    );
    return;
  }
  await transporte.sendMail({ from: smtp.remetente, to: para, subject: assunto, text: texto, html });
}

export async function enviarEmailRecuperacao({ para, nome, link }) {
  const texto = [
    `Olá, ${nome}.`,
    "",
    "Recebemos um pedido para redefinir a sua senha do Checklist TI.",
    "Para criar uma nova senha, abra o link abaixo. Ele vale 30 minutos e pode ser usado uma única vez:",
    "",
    link,
    "",
    "Se você não fez esse pedido, ignore este e-mail. A sua senha atual continua valendo.",
  ].join("\n");

  const html = `
    <p>Olá, ${escaparHtml(nome)}.</p>
    <p>Recebemos um pedido para redefinir a sua senha do Checklist TI.</p>
    <p>Para criar uma nova senha, clique no link abaixo. Ele vale 30 minutos e pode ser usado uma única vez:</p>
    <p><a href="${escaparHtml(link)}">Criar nova senha</a></p>
    <p>Se você não fez esse pedido, ignore este e-mail. A sua senha atual continua valendo.</p>`;

  await enviarEmail({ para, assunto: "Checklist TI: redefinição de senha", texto, html });
}

function escaparHtml(texto) {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
