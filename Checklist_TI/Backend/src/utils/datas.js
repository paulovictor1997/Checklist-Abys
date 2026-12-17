// Datas "só dia" (prazo das tarefas). No banco ficam como DATE; no Prisma chegam como
// Date à meia-noite UTC. A API recebe e devolve o texto "AAAA-MM-DD", sem fuso.
import { dadosInvalidos } from "./erros.js";

const FUSO = "America/Sao_Paulo";
const REGEX_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

// "AAAA-MM-DD" -> Date (meia-noite UTC), validando que o dia existe (ex.: 2026-02-30 não).
export function lerDia(texto, campo = "data") {
  const partes = typeof texto === "string" ? texto.match(REGEX_DIA) : null;
  if (!partes) throw dadosInvalidos(`Informe ${campo} no formato AAAA-MM-DD.`);
  const data = new Date(`${texto}T00:00:00Z`);
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== texto) {
    throw dadosInvalidos(`A ${campo} informada não existe.`);
  }
  return data;
}

// Date (meia-noite UTC) -> "AAAA-MM-DD"
export function formatarDia(data) {
  return data ? data.toISOString().slice(0, 10) : null;
}

// Date -> "DD/MM/AAAA", para textos do histórico.
export function diaBrasileiro(data) {
  const [ano, mes, dia] = formatarDia(data).split("-");
  return `${dia}/${mes}/${ano}`;
}

// Hoje no fuso de Brasília, como Date à meia-noite UTC (comparável com o prazo).
export function hojeBrasilia() {
  const texto = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date());
  return new Date(`${texto}T00:00:00Z`);
}
