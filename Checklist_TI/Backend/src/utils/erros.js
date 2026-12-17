// Erro com status HTTP e mensagem pronta para o usuário.
// O middleware de erros transforma em resposta JSON: { erro, codigo? }.
export class ErroHttp extends Error {
  constructor(status, mensagem, codigo) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

export const naoAutenticado = (mensagem = "Faça login para continuar.") =>
  new ErroHttp(401, mensagem, "NAO_AUTENTICADO");

export const proibido = (mensagem = "Você não tem permissão para esta ação.") =>
  new ErroHttp(403, mensagem, "SEM_PERMISSAO");

export const naoEncontrado = (mensagem = "Registro não encontrado.") =>
  new ErroHttp(404, mensagem, "NAO_ENCONTRADO");

export const dadosInvalidos = (mensagem) => new ErroHttp(400, mensagem, "DADOS_INVALIDOS");

export const conflito = (mensagem) => new ErroHttp(409, mensagem, "CONFLITO");
