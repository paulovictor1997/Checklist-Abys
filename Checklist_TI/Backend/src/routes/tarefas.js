// Tarefas: CRUD, filtros, status, etapas, equipe, atualizações com fotos, descarte e exclusão.
// Rotas sob /api/tarefas. A tarefa é identificada pelo número (ex.: /api/tarefas/12).
//
// Permissões (documentação, "Perfis"):
//   - Ver tarefas e histórico: todos os perfis.
//   - Criar, editar, mudar status, etapas, atualizações, descartar e reabrir: Administrador e Técnico.
//   - Excluir (só tarefa descartada): somente Administrador.
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { exigirLogin, exigirPerfil } from "../middlewares/autenticacao.js";
import { apagarArquivos, gravarFotos, prepararFotos, receberFotos } from "../services/fotos.js";
import { registrarAcao } from "../services/registro.js";
import {
  INCLUDE_LISTA,
  PRIORIDADE_NOME,
  STATUS_ABERTOS,
  STATUS_DE_FLUXO,
  STATUS_NOME,
  buscarTarefa,
  erroResponsavelInvalido,
  exigirNaoDescartada,
  formatarTarefaDetalhe,
  formatarTarefaLista,
  registrarHistorico,
  responsavelAindaValido,
  validar,
  validarEquipe,
  validarResponsavel,
} from "../services/tarefas.js";
import { diaBrasileiro, formatarDia, hojeBrasilia, lerDia } from "../utils/datas.js";
import { ErroHttp, dadosInvalidos, naoEncontrado } from "../utils/erros.js";

export const rotasTarefas = Router();

rotasTarefas.use(exigirLogin);
const podeEditar = exigirPerfil("ADMIN", "TECNICO");
const somenteAdmin = exigirPerfil("ADMIN");

const MAXIMO_ETAPAS = 100;
const ref = (tarefa) => `#${tarefa.numero} "${tarefa.titulo}"`;

// Nomes dos usuários, na ordem alfabética, para os textos do histórico.
async function nomesDe(ids, cliente = prisma) {
  if (!ids.length) return [];
  const usuarios = await cliente.usuario.findMany({
    where: { id: { in: ids } },
    select: { nome: true },
    orderBy: { nome: "asc" },
  });
  return usuarios.map((u) => u.nome);
}

async function responderDetalhe(res, numero, status = 200) {
  const tarefa = await buscarTarefa(String(numero));
  res.status(status).json({ tarefa: formatarTarefaDetalhe(tarefa) });
}

// ── Listar (com busca, filtros, ordenação e contagem por status) ─────────────
const ORDENACOES = ["prazo", "prioridade", "numero", "criadoEm", "atualizadoEm"];

function filtrosDaLista(query) {
  const filtros = [];

  const busca = typeof query.busca === "string" ? query.busca.trim() : "";
  if (busca) {
    const ou = [
      { titulo: { contains: busca, mode: "insensitive" } },
      { descricao: { contains: busca, mode: "insensitive" } },
      { loja: { contains: busca, mode: "insensitive" } },
    ];
    const numero = Number(busca.replace(/^#/, ""));
    if (Number.isInteger(numero) && numero > 0 && numero <= 2_147_483_647) ou.push({ numero });
    filtros.push({ OR: ou });
  }
  // responsavelId: só o responsável principal. pessoaId: responsável OU membro da equipe
  // (é o filtro "tarefas de Fulano" / "minhas tarefas").
  if (query.responsavelId) filtros.push({ responsavelId: String(query.responsavelId) });
  if (query.pessoaId) {
    const id = String(query.pessoaId);
    filtros.push({ OR: [{ responsavelId: id }, { equipe: { some: { usuarioId: id } } }] });
  }
  if (query.prioridade) filtros.push({ prioridade: validar.prioridade(query.prioridade) });
  if (query.loja) filtros.push({ loja: { contains: String(query.loja).trim(), mode: "insensitive" } });
  if (query.prazoDe) filtros.push({ prazo: { gte: lerDia(query.prazoDe, "a data inicial do prazo") } });
  if (query.prazoAte) filtros.push({ prazo: { lte: lerDia(query.prazoAte, "a data final do prazo") } });
  if (query.atrasadas === "true") {
    filtros.push({ prazo: { lt: hojeBrasilia() } }, { status: { in: STATUS_ABERTOS } });
  }
  return filtros;
}

rotasTarefas.get("/", async (req, res) => {
  const { query } = req;
  const filtros = filtrosDaLista(query);

  let status;
  if (query.status) {
    if (!STATUS_NOME[query.status]) throw dadosInvalidos("Status inválido.");
    status = query.status;
  }

  const ordenar = ORDENACOES.includes(query.ordenar) ? query.ordenar : "prazo";
  const direcao = query.direcao === "desc" ? "desc" : "asc";
  const porPagina = Math.min(Math.max(Number.parseInt(query.porPagina, 10) || 50, 1), 100);
  const pagina = Math.max(Number.parseInt(query.pagina, 10) || 1, 1);

  const whereSemStatus = { AND: filtros };
  const where = status ? { AND: [...filtros, { status }] } : whereSemStatus;

  const [tarefas, total, grupos] = await Promise.all([
    prisma.tarefa.findMany({
      where,
      include: INCLUDE_LISTA,
      // Desempate pelo número, para a ordem ser estável entre as páginas.
      orderBy: [{ [ordenar]: direcao }, { numero: ordenar === "numero" ? direcao : "asc" }],
      skip: (pagina - 1) * porPagina,
      take: porPagina,
    }),
    prisma.tarefa.count({ where }),
    // Contagem para as abas de status, com os mesmos filtros (menos o status).
    prisma.tarefa.groupBy({ by: ["status"], where: whereSemStatus, _count: { _all: true } }),
  ]);

  const contagemPorStatus = Object.fromEntries(Object.keys(STATUS_NOME).map((s) => [s, 0]));
  for (const g of grupos) contagemPorStatus[g.status] = g._count._all;

  const hoje = hojeBrasilia();
  res.json({
    tarefas: tarefas.map((t) => formatarTarefaLista(t, hoje)),
    paginacao: { pagina, porPagina, total, totalPaginas: Math.max(Math.ceil(total / porPagina), 1) },
    contagemPorStatus,
  });
});

// ── Responsáveis possíveis (para o formulário e para o filtro) ───────────────
rotasTarefas.get("/responsaveis", async (_req, res) => {
  const responsaveis = await prisma.usuario.findMany({
    where: { ativo: true, perfil: { in: ["ADMIN", "TECNICO"] } },
    select: { id: true, nome: true, perfil: true },
    orderBy: { nome: "asc" },
  });
  res.json({ responsaveis });
});

// ── Detalhe ──────────────────────────────────────────────────────────────────
rotasTarefas.get("/:numero", async (req, res) => {
  await responderDetalhe(res, req.params.numero);
});

// ── Criar ────────────────────────────────────────────────────────────────────
rotasTarefas.post("/", podeEditar, async (req, res) => {
  const corpo = req.body ?? {};
  const dados = {
    titulo: validar.titulo(corpo.titulo),
    descricao: validar.descricao(corpo.descricao),
    prioridade: validar.prioridade(corpo.prioridade),
    prazo: validar.prazo(corpo.prazo),
    loja: validar.loja(corpo.loja),
  };
  const etapas = validar.etapasNaCriacao(corpo.etapas);
  const responsavel = await validarResponsavel(corpo.responsavelId);
  const equipeIds = await validarEquipe(corpo.equipeIds, { responsavelId: responsavel.id });
  const nomesEquipe = await nomesDe(equipeIds);

  const tarefa = await prisma.$transaction(async (tx) => {
    const criada = await tx.tarefa.create({
      data: {
        ...dados,
        responsavelId: responsavel.id,
        criadoPorId: req.usuario.id,
        etapas: { create: etapas.map((texto, i) => ({ texto, ordem: i + 1 })) },
        equipe: { create: equipeIds.map((usuarioId) => ({ usuarioId })) },
      },
    });
    await registrarHistorico(tx, {
      tarefaId: criada.id,
      autorId: req.usuario.id,
      tipo: "CRIADA",
      texto:
        `Tarefa criada. Responsável: ${responsavel.nome}. Prioridade: ${PRIORIDADE_NOME[dados.prioridade]}. ` +
        `Prazo: ${diaBrasileiro(dados.prazo)}.` +
        (nomesEquipe.length ? ` Equipe: ${nomesEquipe.join(", ")}.` : "") +
        (etapas.length ? ` ${etapas.length} ${etapas.length === 1 ? "etapa" : "etapas"}.` : ""),
    });
    await registrarAcao(
      {
        acao: "TAREFA_CRIADA",
        descricao: `Tarefa ${ref(criada)} criada.`,
        usuarioId: req.usuario.id,
        alvoTipo: "Tarefa",
        alvoId: criada.id,
      },
      tx,
    );
    return criada;
  });

  // Ao salvar, o frontend leva o usuário para a página da tarefa.
  await responderDetalhe(res, tarefa.numero, 201);
});

// ── Editar detalhes ──────────────────────────────────────────────────────────
rotasTarefas.patch("/:numero", podeEditar, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, { responsavel: true, equipe: true });
  exigirNaoDescartada(tarefa);
  const corpo = req.body ?? {};

  const dados = {};
  const mudancas = []; // textos do histórico
  const campos = []; // nomes para o registro de ações

  if (corpo.titulo !== undefined) {
    const titulo = validar.titulo(corpo.titulo);
    if (titulo !== tarefa.titulo) {
      dados.titulo = titulo;
      mudancas.push(`Título: "${tarefa.titulo}" → "${titulo}".`);
      campos.push("título");
    }
  }
  if (corpo.descricao !== undefined) {
    const descricao = validar.descricao(corpo.descricao);
    if (descricao !== tarefa.descricao) {
      dados.descricao = descricao;
      mudancas.push("Descrição alterada.");
      campos.push("descrição");
    }
  }
  if (corpo.prioridade !== undefined) {
    const prioridade = validar.prioridade(corpo.prioridade);
    if (prioridade !== tarefa.prioridade) {
      dados.prioridade = prioridade;
      mudancas.push(`Prioridade: ${PRIORIDADE_NOME[tarefa.prioridade]} → ${PRIORIDADE_NOME[prioridade]}.`);
      campos.push("prioridade");
    }
  }
  if (corpo.prazo !== undefined) {
    const prazo = validar.prazo(corpo.prazo);
    if (formatarDia(prazo) !== formatarDia(tarefa.prazo)) {
      dados.prazo = prazo;
      mudancas.push(`Prazo: ${diaBrasileiro(tarefa.prazo)} → ${diaBrasileiro(prazo)}.`);
      campos.push("prazo");
    }
  }
  if (corpo.loja !== undefined) {
    const loja = validar.loja(corpo.loja);
    if (loja !== tarefa.loja) {
      dados.loja = loja;
      mudancas.push(`Loja: ${tarefa.loja ?? "(sem loja)"} → ${loja ?? "(sem loja)"}.`);
      campos.push("loja");
    }
  }
  if (corpo.responsavelId !== undefined && corpo.responsavelId !== tarefa.responsavelId) {
    const responsavel = await validarResponsavel(corpo.responsavelId);
    dados.responsavelId = responsavel.id;
    mudancas.push(`Responsável: ${tarefa.responsavel.nome} → ${responsavel.nome}.`);
    campos.push("responsável");
  }

  // Equipe: equipeIds substitui a lista inteira. Se o novo responsável estava na equipe,
  // ele sai dela (não aparece repetido).
  const responsavelFinal = dados.responsavelId ?? tarefa.responsavelId;
  const equipeAtual = tarefa.equipe.map((m) => m.usuarioId);
  let equipeNova = equipeAtual;
  if (corpo.equipeIds !== undefined) {
    equipeNova = await validarEquipe(corpo.equipeIds, { responsavelId: responsavelFinal, atuais: equipeAtual });
  } else if (equipeAtual.includes(responsavelFinal)) {
    equipeNova = equipeAtual.filter((id) => id !== responsavelFinal);
  }
  const entraram = equipeNova.filter((id) => !equipeAtual.includes(id));
  const sairam = equipeAtual.filter((id) => !equipeNova.includes(id));
  if (entraram.length || sairam.length) {
    const partes = [];
    if (entraram.length) partes.push(`entrou ${(await nomesDe(entraram)).join(", ")}`);
    if (sairam.length) partes.push(`saiu ${(await nomesDe(sairam)).join(", ")}`);
    mudancas.push(`Equipe: ${partes.join("; ")}.`);
    campos.push("equipe");
  }

  if (mudancas.length) {
    await prisma.$transaction(async (tx) => {
      await tx.tarefa.update({ where: { id: tarefa.id }, data: dados });
      if (sairam.length) {
        await tx.tarefaEquipe.deleteMany({ where: { tarefaId: tarefa.id, usuarioId: { in: sairam } } });
      }
      if (entraram.length) {
        await tx.tarefaEquipe.createMany({ data: entraram.map((usuarioId) => ({ tarefaId: tarefa.id, usuarioId })) });
      }
      await registrarHistorico(tx, {
        tarefaId: tarefa.id,
        autorId: req.usuario.id,
        tipo: "EDICAO",
        texto: mudancas.join(" "),
      });
      await registrarAcao(
        {
          acao: "TAREFA_EDITADA",
          descricao: `Tarefa ${ref(tarefa)} editada: ${campos.join(", ")}.`,
          usuarioId: req.usuario.id,
          alvoTipo: "Tarefa",
          alvoId: tarefa.id,
        },
        tx,
      );
    });
  }

  await responderDetalhe(res, tarefa.numero);
});

// ── Mudar status (A fazer, Em andamento, Concluída; pode voltar) ─────────────
rotasTarefas.post("/:numero/status", podeEditar, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, { responsavel: true });
  exigirNaoDescartada(tarefa);

  const novo = req.body?.status;
  if (!STATUS_DE_FLUXO.includes(novo)) {
    throw dadosInvalidos('Status inválido. Use A_FAZER, EM_ANDAMENTO ou CONCLUIDA (para descartar, use "Descartar").');
  }
  if (novo === tarefa.status) throw dadosInvalidos(`A tarefa já está em "${STATUS_NOME[novo]}".`);
  if (STATUS_ABERTOS.includes(novo) && !responsavelAindaValido(tarefa.responsavel)) {
    throw erroResponsavelInvalido(tarefa.responsavel.nome);
  }

  await prisma.$transaction(async (tx) => {
    await tx.tarefa.update({ where: { id: tarefa.id }, data: { status: novo } });
    await registrarHistorico(tx, {
      tarefaId: tarefa.id,
      autorId: req.usuario.id,
      tipo: "STATUS",
      texto: `Status: ${STATUS_NOME[tarefa.status]} → ${STATUS_NOME[novo]}.`,
    });
    await registrarAcao(
      {
        acao: "TAREFA_STATUS",
        descricao: `Tarefa ${ref(tarefa)}: status de "${STATUS_NOME[tarefa.status]}" para "${STATUS_NOME[novo]}".`,
        usuarioId: req.usuario.id,
        alvoTipo: "Tarefa",
        alvoId: tarefa.id,
      },
      tx,
    );
  });

  await responderDetalhe(res, tarefa.numero);
});

// ── Descartar (exige motivo) ─────────────────────────────────────────────────
rotasTarefas.post("/:numero/descartar", podeEditar, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, null);
  if (tarefa.status === "DESCARTADA") throw dadosInvalidos("Esta tarefa já está descartada.");
  const motivo = validar.motivo(req.body?.motivo);

  await prisma.$transaction(async (tx) => {
    await tx.tarefa.update({ where: { id: tarefa.id }, data: { status: "DESCARTADA", motivoDescarte: motivo } });
    await registrarHistorico(tx, {
      tarefaId: tarefa.id,
      autorId: req.usuario.id,
      tipo: "DESCARTE",
      texto: `Tarefa descartada (estava em "${STATUS_NOME[tarefa.status]}"). Motivo: ${motivo}`,
    });
    await registrarAcao(
      {
        acao: "TAREFA_DESCARTADA",
        descricao: `Tarefa ${ref(tarefa)} descartada.`,
        usuarioId: req.usuario.id,
        alvoTipo: "Tarefa",
        alvoId: tarefa.id,
      },
      tx,
    );
  });

  await responderDetalhe(res, tarefa.numero);
});

// ── Reabrir (volta de Descartadas; padrão: "A fazer") ────────────────────────
rotasTarefas.post("/:numero/reabrir", podeEditar, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, { responsavel: true });
  if (tarefa.status !== "DESCARTADA") throw dadosInvalidos("Só tarefas descartadas podem ser reabertas.");

  const novo = req.body?.status ?? "A_FAZER";
  if (!STATUS_DE_FLUXO.includes(novo)) throw dadosInvalidos("Status inválido para reabrir a tarefa.");

  // Se o responsável foi desativado enquanto a tarefa estava descartada, é preciso escolher outro.
  let novoResponsavel = null;
  if (req.body?.responsavelId && req.body.responsavelId !== tarefa.responsavelId) {
    novoResponsavel = await validarResponsavel(req.body.responsavelId);
  } else if (STATUS_ABERTOS.includes(novo) && !responsavelAindaValido(tarefa.responsavel)) {
    throw erroResponsavelInvalido(tarefa.responsavel.nome);
  }

  await prisma.$transaction(async (tx) => {
    await tx.tarefa.update({
      where: { id: tarefa.id },
      data: {
        status: novo,
        motivoDescarte: null,
        ...(novoResponsavel ? { responsavelId: novoResponsavel.id } : {}),
      },
    });
    // O novo responsável não fica repetido na equipe.
    if (novoResponsavel) {
      await tx.tarefaEquipe.deleteMany({ where: { tarefaId: tarefa.id, usuarioId: novoResponsavel.id } });
    }
    await registrarHistorico(tx, {
      tarefaId: tarefa.id,
      autorId: req.usuario.id,
      tipo: "REABERTURA",
      texto:
        `Tarefa reaberta em "${STATUS_NOME[novo]}".` +
        (novoResponsavel ? ` Responsável: ${tarefa.responsavel.nome} → ${novoResponsavel.nome}.` : ""),
    });
    await registrarAcao(
      {
        acao: "TAREFA_REABERTA",
        descricao: `Tarefa ${ref(tarefa)} reaberta em "${STATUS_NOME[novo]}".`,
        usuarioId: req.usuario.id,
        alvoTipo: "Tarefa",
        alvoId: tarefa.id,
      },
      tx,
    );
  });

  await responderDetalhe(res, tarefa.numero);
});

// ── Excluir definitivamente (só descartada, só Administrador, com confirmação) ─
// O corpo precisa trazer { "confirmacao": <número da tarefa> }, para não excluir por engano.
// Apaga a tarefa, as etapas, o histórico, as fotos e os arquivos das fotos no disco.
// O registro de ações guarda quem excluiu e quando.
rotasTarefas.delete("/:numero", somenteAdmin, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, null);
  if (tarefa.status !== "DESCARTADA") {
    throw new ErroHttp(409, "Só tarefas descartadas podem ser excluídas. Descarte a tarefa primeiro.", "TAREFA_NAO_DESCARTADA");
  }
  if (Number(req.body?.confirmacao) !== tarefa.numero) {
    throw dadosInvalidos(`Para confirmar a exclusão, envie o número da tarefa (${tarefa.numero}) em "confirmacao".`);
  }

  const fotos = await prisma.$transaction(async (tx) => {
    const fotos = await tx.foto.findMany({
      where: { atualizacao: { tarefaId: tarefa.id } },
      select: { caminho: true },
    });
    await registrarAcao(
      {
        acao: "TAREFA_EXCLUIDA",
        descricao:
          `Tarefa ${ref(tarefa)} excluída definitivamente, com o histórico` +
          (fotos.length ? ` e ${fotos.length === 1 ? "1 foto" : `${fotos.length} fotos`}.` : "."),
        usuarioId: req.usuario.id,
        alvoTipo: "Tarefa",
        alvoId: tarefa.id,
      },
      tx,
    );
    // Etapas, atualizações e fotos saem junto (onDelete: Cascade no schema).
    await tx.tarefa.delete({ where: { id: tarefa.id } });
    return fotos;
  });

  // Os arquivos só são apagados depois que a exclusão no banco deu certo.
  // Se algum não puder ser apagado, o erro fica no console e a exclusão continua valendo.
  await apagarArquivos(fotos.map((f) => f.caminho));

  res.status(204).end();
});

// ── Etapas ───────────────────────────────────────────────────────────────────
async function buscarEtapa(tarefa, etapaId) {
  const etapa = await prisma.etapa.findFirst({ where: { id: String(etapaId), tarefaId: tarefa.id } });
  if (!etapa) throw naoEncontrado("Etapa não encontrada nesta tarefa.");
  return etapa;
}

rotasTarefas.post("/:numero/etapas", podeEditar, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, null);
  exigirNaoDescartada(tarefa);
  const texto = validar.etapa(req.body?.texto);

  await prisma.$transaction(async (tx) => {
    const { _count, _max } = await tx.etapa.aggregate({
      where: { tarefaId: tarefa.id },
      _count: { _all: true },
      _max: { ordem: true },
    });
    if (_count._all >= MAXIMO_ETAPAS) throw dadosInvalidos(`A tarefa pode ter no máximo ${MAXIMO_ETAPAS} etapas.`);
    await tx.etapa.create({ data: { tarefaId: tarefa.id, texto, ordem: (_max.ordem ?? 0) + 1 } });
    await registrarHistorico(tx, {
      tarefaId: tarefa.id,
      autorId: req.usuario.id,
      tipo: "ETAPA",
      texto: `Etapa adicionada: "${texto}".`,
    });
  });

  await responderDetalhe(res, tarefa.numero, 201);
});

// Marcar/desmarcar como concluída e/ou corrigir o texto.
rotasTarefas.patch("/:numero/etapas/:etapaId", podeEditar, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, null);
  exigirNaoDescartada(tarefa);
  const etapa = await buscarEtapa(tarefa, req.params.etapaId);
  const corpo = req.body ?? {};

  const dados = {};
  const mudancas = [];
  if (corpo.texto !== undefined) {
    const texto = validar.etapa(corpo.texto);
    if (texto !== etapa.texto) {
      dados.texto = texto;
      mudancas.push(`Etapa renomeada: "${etapa.texto}" → "${texto}".`);
    }
  }
  if (corpo.concluida !== undefined) {
    if (typeof corpo.concluida !== "boolean") throw dadosInvalidos('"concluida" deve ser true ou false.');
    if (corpo.concluida !== etapa.concluida) {
      dados.concluida = corpo.concluida;
      const nome = dados.texto ?? etapa.texto;
      mudancas.push(corpo.concluida ? `Etapa concluída: "${nome}".` : `Etapa desmarcada: "${nome}".`);
    }
  }

  if (mudancas.length) {
    await prisma.$transaction(async (tx) => {
      await tx.etapa.update({ where: { id: etapa.id }, data: dados });
      await registrarHistorico(tx, {
        tarefaId: tarefa.id,
        autorId: req.usuario.id,
        tipo: "ETAPA",
        texto: mudancas.join(" "),
      });
    });
  }

  await responderDetalhe(res, tarefa.numero);
});

rotasTarefas.delete("/:numero/etapas/:etapaId", podeEditar, async (req, res) => {
  const tarefa = await buscarTarefa(req.params.numero, null);
  exigirNaoDescartada(tarefa);
  const etapa = await buscarEtapa(tarefa, req.params.etapaId);

  await prisma.$transaction(async (tx) => {
    await tx.etapa.delete({ where: { id: etapa.id } });
    await registrarHistorico(tx, {
      tarefaId: tarefa.id,
      autorId: req.usuario.id,
      tipo: "ETAPA",
      texto: `Etapa removida: "${etapa.texto}".`,
    });
  });

  await responderDetalhe(res, tarefa.numero);
});

// ── Atualizações (registro do andamento, com fotos) ──────────────────────────
// Aceita dois formatos:
//   - JSON { texto }: atualização só com texto.
//   - multipart/form-data com o campo "texto" e até 10 arquivos no campo "fotos".
// Com fotos, o texto é opcional (ex.: o técnico só tira a foto pelo celular).

// Confere a tarefa ANTES de receber os arquivos: tarefa inexistente ou descartada é
// recusada sem o servidor precisar ler as fotos.
async function carregarTarefaEditavel(req, _res, next) {
  const tarefa = await buscarTarefa(req.params.numero, null);
  exigirNaoDescartada(tarefa);
  req.tarefa = tarefa;
  next();
}

const textoSoDeFotos = (quantidade) => (quantidade === 1 ? "1 foto enviada." : `${quantidade} fotos enviadas.`);

rotasTarefas.post("/:numero/atualizacoes", podeEditar, carregarTarefaEditavel, receberFotos, async (req, res) => {
  const { tarefa } = req;
  const arquivos = req.files ?? [];
  const textoInformado = typeof req.body?.texto === "string" ? req.body.texto.trim() : "";
  const texto = arquivos.length && !textoInformado ? textoSoDeFotos(arquivos.length) : validar.nota(req.body?.texto);

  // Converte tudo antes de gravar; grava no disco antes do banco. Se o banco falhar,
  // os arquivos recém-gravados são apagados, para não sobrar foto sem dono.
  const gravadas = await gravarFotos(await prepararFotos(arquivos));
  try {
    await prisma.$transaction(async (tx) => {
      const atualizacao = await registrarHistorico(tx, {
        tarefaId: tarefa.id,
        autorId: req.usuario.id,
        tipo: "NOTA",
        texto,
      });
      if (gravadas.length) {
        await tx.foto.createMany({
          data: gravadas.map((foto, i) => ({ ...foto, ordem: i + 1, atualizacaoId: atualizacao.id })),
        });
      }
    });
  } catch (erro) {
    await apagarArquivos(gravadas.map((f) => f.caminho));
    throw erro;
  }

  await responderDetalhe(res, tarefa.numero, 201);
});

