// Registro de ações: consulta, somente Administrador. Rotas sob /api/registro.
// A lista vem da ação mais recente para a mais antiga, com data, usuário e descrição
// (documentação, tela "Registro de ações"). Ninguém edita nem apaga o registro pela API.
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { exigirLogin, exigirPerfil } from "../middlewares/autenticacao.js";
import { ACOES, CATEGORIAS, acoesDaCategoria, categoriaDaAcao, nomeDaAcao } from "../services/registro.js";
import { inicioDoDiaEmBrasilia, lerDia, somarDias } from "../utils/datas.js";
import { dadosInvalidos } from "../utils/erros.js";

export const rotasRegistro = Router();

rotasRegistro.use(exigirLogin, exigirPerfil("ADMIN"));

const TIPOS_DE_ALVO = ["Tarefa", "Usuario"];
const LIMITE_BUSCA = 100;

// ── Opções do filtro de ação (agrupadas por categoria) ───────────────────────
rotasRegistro.get("/acoes", (_req, res) => {
  res.json({
    categorias: Object.entries(CATEGORIAS).map(([codigo, nome]) => ({
      codigo,
      nome,
      acoes: acoesDaCategoria(codigo).map((acao) => ({ codigo: acao, nome: ACOES[acao].nome })),
    })),
  });
});

// ── Lista ────────────────────────────────────────────────────────────────────
// Filtros (todos opcionais, combináveis):
//   usuarioId  quem fez a ação
//   categoria  ACESSO, TAREFAS ou USUARIOS
//   acao       código de uma ação (ex.: TAREFA_EXCLUIDA)
//   alvoTipo + alvoId  ações sobre uma tarefa ou um usuário específico
//   busca      trecho da descrição
//   de, ate    dias (AAAA-MM-DD) no horário de Brasília, inclusive
// Paginação: pagina (padrão 1), porPagina (padrão 50, máximo 100).
function filtrosDoRegistro(query) {
  const filtros = [];

  if (query.usuarioId) filtros.push({ usuarioId: String(query.usuarioId) });
  if (query.categoria) {
    if (!CATEGORIAS[query.categoria]) throw dadosInvalidos("Categoria inválida. Use ACESSO, TAREFAS ou USUARIOS.");
    filtros.push({ acao: { in: acoesDaCategoria(query.categoria) } });
  }
  if (query.acao) {
    if (!ACOES[query.acao]) throw dadosInvalidos("Ação inválida.");
    filtros.push({ acao: query.acao });
  }
  if (query.alvoTipo) {
    if (!TIPOS_DE_ALVO.includes(query.alvoTipo)) throw dadosInvalidos("Tipo de alvo inválido. Use Tarefa ou Usuario.");
    filtros.push({ alvoTipo: query.alvoTipo });
  }
  if (query.alvoId) filtros.push({ alvoId: String(query.alvoId) });

  const busca = typeof query.busca === "string" ? query.busca.trim() : "";
  if (busca) {
    if (busca.length > LIMITE_BUSCA) throw dadosInvalidos(`A busca pode ter no máximo ${LIMITE_BUSCA} caracteres.`);
    filtros.push({ descricao: { contains: busca, mode: "insensitive" } });
  }

  const de = query.de ? lerDia(query.de, "a data inicial") : null;
  const ate = query.ate ? lerDia(query.ate, "a data final") : null;
  if (de && ate && de > ate) throw dadosInvalidos("A data inicial não pode ser depois da data final.");
  if (de) filtros.push({ criadoEm: { gte: inicioDoDiaEmBrasilia(de) } });
  if (ate) filtros.push({ criadoEm: { lt: inicioDoDiaEmBrasilia(somarDias(ate, 1)) } });

  return filtros;
}

// Dados atuais dos alvos da página: o número da tarefa (para o link) e o nome do usuário.
// Tarefa excluída não existe mais: volta com existe = false e numero = null.
async function carregarAlvos(registros) {
  const ids = (tipo) => [...new Set(registros.filter((r) => r.alvoTipo === tipo && r.alvoId).map((r) => r.alvoId))];
  const idsTarefas = ids("Tarefa");
  const idsUsuarios = ids("Usuario");
  const [tarefas, usuarios] = await Promise.all([
    idsTarefas.length
      ? prisma.tarefa.findMany({ where: { id: { in: idsTarefas } }, select: { id: true, numero: true, titulo: true } })
      : [],
    idsUsuarios.length
      ? prisma.usuario.findMany({ where: { id: { in: idsUsuarios } }, select: { id: true, nome: true, login: true } })
      : [],
  ]);
  return {
    Tarefa: new Map(tarefas.map((t) => [t.id, t])),
    Usuario: new Map(usuarios.map((u) => [u.id, u])),
  };
}

function formatarAlvo(registro, alvos) {
  if (!registro.alvoTipo) return null;
  const atual = alvos[registro.alvoTipo]?.get(registro.alvoId);
  const alvo = { tipo: registro.alvoTipo, id: registro.alvoId, existe: Boolean(atual) };
  if (registro.alvoTipo === "Tarefa") Object.assign(alvo, { numero: atual?.numero ?? null, titulo: atual?.titulo ?? null });
  if (registro.alvoTipo === "Usuario") Object.assign(alvo, { nome: atual?.nome ?? null, login: atual?.login ?? null });
  return alvo;
}

rotasRegistro.get("/", async (req, res) => {
  const where = { AND: filtrosDoRegistro(req.query) };
  const porPagina = Math.min(Math.max(Number.parseInt(req.query.porPagina, 10) || 50, 1), 100);
  const pagina = Math.max(Number.parseInt(req.query.pagina, 10) || 1, 1);

  const [registros, total] = await Promise.all([
    prisma.registroAcao.findMany({
      where,
      // Desempate pelo id, para a ordem ser estável entre as páginas.
      orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
      skip: (pagina - 1) * porPagina,
      take: porPagina,
      include: { usuario: { select: { id: true, nome: true, login: true, ativo: true } } },
    }),
    prisma.registroAcao.count({ where }),
  ]);
  const alvos = await carregarAlvos(registros);

  res.json({
    registros: registros.map((r) => ({
      id: r.id,
      criadoEm: r.criadoEm,
      acao: r.acao,
      acaoNome: nomeDaAcao(r.acao),
      categoria: categoriaDaAcao(r.acao),
      descricao: r.descricao,
      usuario: r.usuario,
      alvo: formatarAlvo(r, alvos),
    })),
    paginacao: { pagina, porPagina, total, totalPaginas: Math.max(Math.ceil(total / porPagina), 1) },
  });
});
