// Respostas de erro em JSON: { erro: "mensagem para o usuário", codigo }.
import { ErroHttp } from "../utils/erros.js";

export function rotaNaoEncontrada(_req, res) {
  res.status(404).json({ erro: "Rota não encontrada.", codigo: "ROTA_NAO_ENCONTRADA" });
}

// eslint-disable-next-line no-unused-vars
export function tratarErros(erro, _req, res, _next) {
  if (erro instanceof ErroHttp) {
    return res.status(erro.status).json({ erro: erro.message, codigo: erro.codigo });
  }
  // JSON malformado ou corpo grande demais (express.json).
  if (erro.type === "entity.parse.failed") {
    return res.status(400).json({ erro: "O corpo da requisição não é um JSON válido.", codigo: "JSON_INVALIDO" });
  }
  if (erro.type === "entity.too.large") {
    return res.status(413).json({ erro: "Os dados enviados são grandes demais.", codigo: "MUITO_GRANDE" });
  }

  console.error(erro);
  res.status(500).json({ erro: "Erro interno do servidor. Tente novamente.", codigo: "ERRO_INTERNO" });
}
