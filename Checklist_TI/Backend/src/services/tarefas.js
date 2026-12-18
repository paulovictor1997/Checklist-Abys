// Regras e formatação das tarefas, usadas pelas rotas de /api/tarefas.
import { prisma } from "../lib/prisma.js";
import { urlDaFoto } from "./fotos.js";
import { formatarDia, hojeBrasilia, lerDia } from "../utils/datas.js";
import { ErroHttp, dadosInvalidos, naoEncontrado } from "../utils/erros.js";

export const STATUS_NOME = {
  A_FAZER: "A fazer",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDA: "Concluída",
  DESCARTADA: "Descartada",
};
export const PRIORIDADE_NOME = { ALTA: "Alta", MEDIA: "Média", BAIXA: "Baixa" };

// Status em que a tarefa está "em aberto" (e pode ficar atrasada).
export const STATUS_ABERTOS = ["A_FAZER", "EM_ANDAMENTO"];
// Status que se escolhe na linha do tempo da tarefa (descartar tem rota própria).
export const STATUS_DE_FLUXO = ["A_FAZER", "EM_ANDAMENTO", "CONCLUIDA"];

const LIMITES = {
  titulo: 150,
  descricao: 5000,
  loja: 100,
  etapa: 300,
  nota: 5000,
  motivo: 1000,
  etapasNaCriacao: 50,
  equipe: 30,
};

// ── Validação de campos ──────────────────────────────────────────────────────
function textoObrigatorio(valor, nomeCampo, maximo) {
  const texto = typeof valor === "string" ? valor.trim() : "";
  if (!texto) throw dadosInvalidos(`Informe ${nomeCampo}.`);
  if (texto.length > maximo) throw dadosInvalidos(`O campo ${nomeCampo} pode ter no máximo ${maximo} caracteres.`);
  return texto;
}

export const validar = {
  titulo: (v) => textoObrigatorio(v, "o título", LIMITES.titulo),
  descricao: (v) => textoObrigatorio(v, "a descrição", LIMITES.descricao),
  etapa: (v) => textoObrigatorio(v, "o texto da etapa", LIMITES.etapa),
  nota: (v) => textoObrigatorio(v, "o texto da atualização", LIMITES.nota),
  motivo: (v) => textoObrigatorio(v, "o motivo do descarte", LIMITES.motivo),
  prazo: (v) => lerDia(v, "o prazo"),
  prioridade(v) {
    if (!PRIORIDADE_NOME[v]) throw dadosInvalidos("Prioridade inválida. Use ALTA, MEDIA ou BAIXA.");
    return v;
  },
  // Loja é opcional: vazio vira null.
  loja(v) {
    if (v === null || v === undefined) return null;
    if (typeof v !== "string") throw dadosInvalidos("Loja inválida.");
    const texto = v.trim();
    if (texto.length > LIMITES.loja) throw dadosInvalidos(`A loja pode ter no máximo ${LIMITES.loja} caracteres.`);
    return texto || null;
  },
  etapasNaCriacao(v) {
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) throw dadosInvalidos("As etapas devem ser uma lista de textos.");
    if (v.length > LIMITES.etapasNaCriacao) {
      throw dadosInvalidos(`A tarefa pode ser criada com no máximo ${LIMITES.etapasNaCriacao} etapas.`);
    }
    // Linhas em branco do formulário são ignoradas.
    return v.filter((t) => typeof t === "string" && t.trim()).map((t) => validar.etapa(t));
  },
};

// Responsável: somente usuário ativo com perfil Administrador ou Técnico.
export async function validarResponsavel(responsavelId, cliente = prisma) {
  if (typeof responsavelId !== "string" || !responsavelId) throw dadosInvalidos("Escolha o responsável.");
  const usuario = await cliente.usuario.findUnique({
    where: { id: responsavelId },
    select: { id: true, nome: true, ativo: true, perfil: true },
  });
  if (!usuario || !usuario.ativo || !["ADMIN", "TECNICO"].includes(usuario.perfil)) {
    throw dadosInvalidos("O responsável precisa ser um usuário ativo com perfil Administrador ou Técnico.");
  }
  return usuario;
}

// Equipe: lista de ids de usuários. Quem entra na equipe segue a mesma regra do responsável
// (ativo, Administrador ou Técnico). Quem já estava na equipe pode continuar mesmo que
// tenha sido desativado depois, para a edição de outros campos não falhar por causa disso.
// O responsável principal nunca aparece repetido na equipe.
export async function validarEquipe(ids, { responsavelId, atuais = [] }, cliente = prisma) {
  if (ids === undefined || ids === null) return [];
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string" || !id)) {
    throw dadosInvalidos("A equipe deve ser uma lista de usuários.");
  }
  const unicos = [...new Set(ids)].filter((id) => id !== responsavelId);
  if (unicos.length > LIMITES.equipe) {
    throw dadosInvalidos(`A equipe pode ter no máximo ${LIMITES.equipe} pessoas.`);
  }
  const novos = unicos.filter((id) => !atuais.includes(id));
  if (novos.length) {
    const validos = await cliente.usuario.count({
      where: { id: { in: novos }, ativo: true, perfil: { in: ["ADMIN", "TECNICO"] } },
    });
    if (validos !== novos.length) {
      throw dadosInvalidos("Na equipe só entram usuários ativos com perfil Administrador ou Técnico.");
    }
  }
  return unicos;
}

// Ao reabrir ou voltar uma tarefa para um status em aberto, o responsável atual
// precisa continuar válido (ele pode ter sido desativado depois).
export function responsavelAindaValido(responsavel) {
  return responsavel.ativo && ["ADMIN", "TECNICO"].includes(responsavel.perfil);
}

export const erroResponsavelInvalido = (nome) =>
  new ErroHttp(
    409,
    `O responsável atual (${nome}) não está mais ativo como Administrador ou Técnico. Escolha outro responsável.`,
    "RESPONSAVEL_INVALIDO",
  );

// ── Busca ────────────────────────────────────────────────────────────────────
export function lerNumero(texto) {
  const numero = Number(texto);
  if (!Number.isInteger(numero) || numero < 1 || numero > 2_147_483_647) {
    throw naoEncontrado("Tarefa não encontrada.");
  }
  return numero;
}

const USUARIO_RESUMO = { select: { id: true, nome: true, ativo: true, perfil: true } };
const EQUIPE = { include: { usuario: USUARIO_RESUMO }, orderBy: { usuario: { nome: "asc" } } };

export const INCLUDE_DETALHE = {
  responsavel: USUARIO_RESUMO,
  criadoPor: { select: { id: true, nome: true } },
  equipe: EQUIPE,
  etapas: { orderBy: { ordem: "asc" } },
  atualizacoes: {
    orderBy: { criadoEm: "desc" },
    include: {
      autor: { select: { id: true, nome: true } },
      fotos: { select: { id: true, tamanhoBytes: true }, orderBy: { ordem: "asc" } },
    },
  },
};

export const INCLUDE_LISTA = {
  responsavel: USUARIO_RESUMO,
  equipe: EQUIPE,
  etapas: { select: { concluida: true } },
};

// include: null busca só os campos da própria tarefa.
export async function buscarTarefa(numeroTexto, include = INCLUDE_DETALHE, cliente = prisma) {
  const tarefa = await cliente.tarefa.findUnique({
    where: { numero: lerNumero(numeroTexto) },
    ...(include ? { include } : {}),
  });
  if (!tarefa) throw naoEncontrado("Tarefa não encontrada.");
  return tarefa;
}

export function exigirNaoDescartada(tarefa) {
  if (tarefa.status === "DESCARTADA") {
    throw new ErroHttp(409, "Esta tarefa está descartada. Reabra a tarefa para alterá-la.", "TAREFA_DESCARTADA");
  }
}

// ── Histórico ────────────────────────────────────────────────────────────────
// Grava uma entrada no histórico e atualiza a data de "última atividade" da tarefa.
// O histórico não tem rota de edição nem de exclusão: só some se a tarefa for excluída.
export async function registrarHistorico(tx, { tarefaId, autorId, tipo, texto }) {
  const atualizacao = await tx.atualizacao.create({ data: { tarefaId, autorId, tipo, texto } });
  await tx.tarefa.update({ where: { id: tarefaId }, data: { atualizadoEm: new Date() } });
  return atualizacao;
}

// ── Formatação para a API ────────────────────────────────────────────────────
export function estaAtrasada(tarefa, hoje = hojeBrasilia()) {
  return STATUS_ABERTOS.includes(tarefa.status) && tarefa.prazo < hoje;
}

function progresso(etapas) {
  return { concluidas: etapas.filter((e) => e.concluida).length, total: etapas.length };
}

function responsavelPublico({ id, nome, ativo }) {
  return { id, nome, ativo };
}

export function formatarTarefaLista(tarefa, hoje = hojeBrasilia()) {
  return {
    id: tarefa.id,
    numero: tarefa.numero,
    titulo: tarefa.titulo,
    prioridade: tarefa.prioridade,
    prazo: formatarDia(tarefa.prazo),
    loja: tarefa.loja,
    status: tarefa.status,
    atrasada: estaAtrasada(tarefa, hoje),
    responsavel: responsavelPublico(tarefa.responsavel),
    equipe: tarefa.equipe.map((m) => responsavelPublico(m.usuario)),
    progresso: progresso(tarefa.etapas),
    criadoEm: tarefa.criadoEm,
    atualizadoEm: tarefa.atualizadoEm,
  };
}

export function formatarTarefaDetalhe(tarefa) {
  return {
    ...formatarTarefaLista(tarefa),
    descricao: tarefa.descricao,
    motivoDescarte: tarefa.motivoDescarte,
    criadoPor: tarefa.criadoPor,
    etapas: tarefa.etapas.map(({ id, texto, concluida, ordem }) => ({ id, texto, concluida, ordem })),
    historico: tarefa.atualizacoes.map((a) => ({
      id: a.id,
      tipo: a.tipo,
      texto: a.texto,
      criadoEm: a.criadoEm,
      autor: a.autor,
      fotos: a.fotos.map((f) => ({ id: f.id, tamanhoBytes: f.tamanhoBytes, url: urlDaFoto(f.id) })),
    })),
  };
}
