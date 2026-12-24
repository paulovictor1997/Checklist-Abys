import { dadosInvalidos } from "./erros.js";

const FUSO = "America/Sao_Paulo";
const REGEX_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

const diaBrasileiroDoTexto = (texto) => texto.split("-").reverse().join("/");

export function lerDia(texto, campo = "data") {
  const partes = typeof texto === "string" ? texto.match(REGEX_DIA) : null;
  if (!partes) throw dadosInvalidos(`Informe ${campo} no formato AAAA-MM-DD.`);
  const data = new Date(`${texto}T00:00:00Z`);
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== texto) {
    throw dadosInvalidos(`A data ${diaBrasileiroDoTexto(texto)} não existe. Confira ${campo}.`);
  }
  return data;
}

export function formatarDia(data) {
  return data ? data.toISOString().slice(0, 10) : null;
}

export function diaBrasileiro(data) {
  const [ano, mes, dia] = formatarDia(data).split("-");
  return `${dia}/${mes}/${ano}`;
}

export function inicioDoDiaEmBrasilia(dia) {
  return new Date(dia.getTime() + 3 * 60 * 60 * 1000);
}

export function somarDias(dia, dias) {
  return new Date(dia.getTime() + dias * 24 * 60 * 60 * 1000);
}

export function hojeBrasilia() {
  const texto = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date());
  return new Date(`${texto}T00:00:00Z`);
}
