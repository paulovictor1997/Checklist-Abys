import { prisma } from "../lib/prisma.js";

export function registrarAcao({ acao, descricao, usuarioId, alvoTipo = null, alvoId = null }, cliente = prisma) {
  return cliente.registroAcao.create({
    data: { acao, descricao, usuarioId, alvoTipo, alvoId },
  });
}

export const CATEGORIAS = {
  ACESSO: "Acesso e senhas",
  TAREFAS: "Tarefas",
  USUARIOS: "Usuários",
};

export const ACOES = {
  LOGIN: { nome: "Login", categoria: "ACESSO" },
  SENHA_DEFINITIVA_CRIADA: { nome: "Senha definitiva criada", categoria: "ACESSO" },
  SENHA_ALTERADA: { nome: "Senha alterada", categoria: "ACESSO" },
  SENHA_REDEFINIDA_POR_EMAIL: { nome: "Senha redefinida por e-mail", categoria: "ACESSO" },
  USUARIO_BLOQUEADO: { nome: "Bloqueio por senha errada", categoria: "ACESSO" },

  TAREFA_CRIADA: { nome: "Tarefa criada", categoria: "TAREFAS" },
  TAREFA_EDITADA: { nome: "Tarefa editada", categoria: "TAREFAS" },
  TAREFA_STATUS: { nome: "Status alterado", categoria: "TAREFAS" },
  TAREFA_DESCARTADA: { nome: "Tarefa descartada", categoria: "TAREFAS" },
  TAREFA_REABERTA: { nome: "Tarefa reaberta", categoria: "TAREFAS" },
  TAREFA_EXCLUIDA: { nome: "Tarefa excluída", categoria: "TAREFAS" },

  USUARIO_CRIADO: { nome: "Usuário cadastrado", categoria: "USUARIOS" },
  USUARIO_EDITADO: { nome: "Usuário editado", categoria: "USUARIOS" },
  USUARIO_PERFIL_ALTERADO: { nome: "Perfil alterado", categoria: "USUARIOS" },
  USUARIO_SENHA_REDEFINIDA: { nome: "Senha redefinida pelo administrador", categoria: "USUARIOS" },
  USUARIO_DESBLOQUEADO: { nome: "Usuário desbloqueado", categoria: "USUARIOS" },
  USUARIO_DESATIVADO: { nome: "Usuário desativado", categoria: "USUARIOS" },
  USUARIO_REATIVADO: { nome: "Usuário reativado", categoria: "USUARIOS" },
};

export const acoesDaCategoria = (categoria) =>
  Object.entries(ACOES)
    .filter(([, a]) => a.categoria === categoria)
    .map(([codigo]) => codigo);

export const nomeDaAcao = (codigo) => ACOES[codigo]?.nome ?? codigo;
export const categoriaDaAcao = (codigo) => ACOES[codigo]?.categoria ?? null;
