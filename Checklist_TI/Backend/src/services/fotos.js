// Fotos das tarefas (documentação, "Armazenamento das fotos").
//
//   1. O Multer recebe as fotos junto com a atualização (campo "fotos", multipart/form-data).
//      Aceita só JPEG, PNG ou WebP, até 10 MB cada.
//   2. O Sharp confere o conteúdo real do arquivo (não só o tipo informado pelo navegador),
//      gira conforme a orientação da câmera, reduz para no máximo 1600 px no maior lado e
//      salva em JPEG. Os metadados (EXIF, inclusive localização GPS) não são copiados.
//   3. O arquivo recebe um nome aleatório e vai para <pasta de fotos>/AAAA/MM/.
//      O banco guarda só o caminho relativo (ex.: "2026/12/<uuid>.jpg") e o tamanho.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import sharp from "sharp";
import { config } from "../config.js";
import { hojeBrasilia } from "../utils/datas.js";
import { ErroHttp, dadosInvalidos } from "../utils/erros.js";

export const LIMITES_FOTOS = {
  tamanhoMaximoMB: 10,
  porAtualizacao: 10,
  ladoMaximoPx: 1600,
  qualidadeJpeg: 80,
};

const CAMPO_FOTOS = "fotos";
const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
const FORMATOS_ACEITOS = ["jpeg", "png", "webp"]; // formatos reais, lidos pelo Sharp

// Nome original só para as mensagens de erro (nunca é usado no disco).
function nomeParaMensagem(nome) {
  const texto = String(nome ?? "").trim() || "sem nome";
  return texto.length > 60 ? `${texto.slice(0, 57)}...` : texto;
}

// ── Recebimento (Multer) ─────────────────────────────────────────────────────
// Em memória: as fotos ainda vão passar pelo Sharp, e o original nunca é gravado.
const upload = multer({
  storage: multer.memoryStorage(),
  defParamCharset: "utf8", // nomes de arquivo com acento nas mensagens de erro
  limits: {
    fileSize: LIMITES_FOTOS.tamanhoMaximoMB * 1024 * 1024,
    files: LIMITES_FOTOS.porAtualizacao,
    fields: 5,
    fieldSize: 64 * 1024, // o texto da atualização (até 5000 caracteres) cabe com folga
    parts: LIMITES_FOTOS.porAtualizacao + 5,
  },
  fileFilter(_req, arquivo, callback) {
    if (arquivo.fieldname !== CAMPO_FOTOS) {
      return callback(dadosInvalidos(`Envie as fotos no campo "${CAMPO_FOTOS}".`));
    }
    if (!TIPOS_ACEITOS.includes(arquivo.mimetype)) {
      return callback(
        new ErroHttp(
          415,
          `O arquivo "${nomeParaMensagem(arquivo.originalname)}" não é uma imagem JPEG, PNG ou WebP.`,
          "TIPO_DE_ARQUIVO_INVALIDO",
        ),
      );
    }
    callback(null, true);
  },
}).array(CAMPO_FOTOS, LIMITES_FOTOS.porAtualizacao);

function traduzirErroUpload(erro) {
  if (erro instanceof ErroHttp) return erro;
  if (erro instanceof multer.MulterError) {
    switch (erro.code) {
      case "LIMIT_FILE_SIZE":
        return new ErroHttp(
          413,
          `A foto "${nomeParaMensagem(erro.filename)}" passa de ${LIMITES_FOTOS.tamanhoMaximoMB} MB.`,
          "FOTO_GRANDE_DEMAIS",
        );
      case "LIMIT_FILE_COUNT":
      case "LIMIT_PART_COUNT":
        return dadosInvalidos(`Envie no máximo ${LIMITES_FOTOS.porAtualizacao} fotos por atualização.`);
      case "LIMIT_UNEXPECTED_FILE":
        // O .array() usa este código também quando passa do número máximo de fotos.
        return erro.field === CAMPO_FOTOS
          ? dadosInvalidos(`Envie no máximo ${LIMITES_FOTOS.porAtualizacao} fotos por atualização.`)
          : dadosInvalidos(`Envie as fotos no campo "${CAMPO_FOTOS}".`);
      case "LIMIT_FIELD_VALUE":
        return dadosInvalidos("O texto da atualização é grande demais.");
      default:
        return dadosInvalidos("Os dados enviados não puderam ser lidos. Tente enviar de novo.");
    }
  }
  // Envio interrompido ou formulário malformado (erro do leitor de multipart).
  return dadosInvalidos("O envio das fotos não chegou completo. Tente enviar de novo.");
}

// Middleware: lê o formulário multipart (texto + fotos) e deixa as fotos em req.files.
// Requisições em JSON (atualização só com texto) passam direto.
export function receberFotos(req, res, next) {
  if (!req.is("multipart/form-data")) {
    req.files = [];
    return next();
  }
  upload(req, res, (erro) => (erro ? next(traduzirErroUpload(erro)) : next()));
}

// ── Conversão (Sharp) ────────────────────────────────────────────────────────
async function converter(arquivo) {
  const invalida = () =>
    new ErroHttp(
      415,
      `O arquivo "${nomeParaMensagem(arquivo.originalname)}" não é uma imagem JPEG, PNG ou WebP válida.`,
      "TIPO_DE_ARQUIVO_INVALIDO",
    );

  let formato;
  try {
    ({ format: formato } = await sharp(arquivo.buffer).metadata());
  } catch {
    throw invalida();
  }
  if (!FORMATOS_ACEITOS.includes(formato)) throw invalida();

  try {
    return await sharp(arquivo.buffer)
      .rotate() // sem ângulo: aplica a orientação gravada pela câmera do celular
      .resize({
        width: LIMITES_FOTOS.ladoMaximoPx,
        height: LIMITES_FOTOS.ladoMaximoPx,
        fit: "inside",
        withoutEnlargement: true,
      })
      .flatten({ background: "#ffffff" }) // PNG/WebP com transparência: fundo branco no JPEG
      .jpeg({ quality: LIMITES_FOTOS.qualidadeJpeg, mozjpeg: true })
      .toBuffer();
  } catch {
    throw invalida();
  }
}

// Converte todas antes de gravar qualquer uma: se uma falhar, nada vai para o disco.
// Uma de cada vez, para não multiplicar o uso de memória.
export async function prepararFotos(arquivos = []) {
  const prontas = [];
  for (const arquivo of arquivos) prontas.push(await converter(arquivo));
  return prontas;
}

// ── Disco ────────────────────────────────────────────────────────────────────
// Caminho relativo do banco -> caminho absoluto, sem permitir sair da pasta de fotos.
export function caminhoAbsoluto(caminho) {
  const absoluto = path.resolve(config.pastaFotos, caminho);
  const relativo = path.relative(config.pastaFotos, absoluto);
  if (!relativo || relativo.startsWith("..") || path.isAbsolute(relativo)) {
    throw new Error(`Caminho de foto fora da pasta de fotos: ${caminho}`);
  }
  return absoluto;
}

export async function apagarArquivos(caminhos) {
  const resultados = await Promise.allSettled(
    // async: um caminho inválido vira "rejected" aqui, sem interromper a limpeza das outras.
    caminhos.map(async (caminho) => fs.rm(caminhoAbsoluto(caminho), { force: true })),
  );
  resultados.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`Não foi possível apagar a foto ${caminhos[i]}:`, r.reason?.message ?? r.reason);
    }
  });
}

// Grava as fotos já convertidas em AAAA/MM (mês de Brasília). Devolve { caminho, tamanhoBytes }.
// Se uma gravação falhar, apaga as que já tinham sido gravadas.
export async function gravarFotos(buffers) {
  if (!buffers.length) return [];
  const [ano, mes] = hojeBrasilia().toISOString().slice(0, 7).split("-");
  await fs.mkdir(path.join(config.pastaFotos, ano, mes), { recursive: true });

  const gravadas = [];
  try {
    for (const buffer of buffers) {
      const caminho = `${ano}/${mes}/${crypto.randomUUID()}.jpg`;
      await fs.writeFile(caminhoAbsoluto(caminho), buffer, { flag: "wx" });
      gravadas.push({ caminho, tamanhoBytes: buffer.length });
    }
  } catch (erro) {
    await apagarArquivos(gravadas.map((g) => g.caminho));
    throw erro;
  }
  return gravadas;
}

export const urlDaFoto = (id) => `/api/fotos/${id}`;
