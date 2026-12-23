// Registro de ações (quem fez o quê e quando).
// A gravação acontece nas próprias rotas; a consulta fica em routes/registro.js.
// Nunca incluir senhas ou tokens na descrição.
import { prisma } from "../lib/prisma.js";

// `cliente` permite gravar dentro de uma transação (prisma.$transaction).
export function registrarAcao({ acao, descricao, usuarioId, alvoTipo = null, alvoId = null }, cliente = prisma) {
  return cliente.registroAcao.create({
    data: { acao, descricao, usuarioId, alvoTipo, alvoId },
  });
}

// Categorias, para o filtro da tela de registro.
export const CATEGORIAS = {
  ACESSO: "Acesso e senhas",
  TAREFAS: "Tarefas",
  USUARIOS: "Usuários",
};

// Todas as ações gravadas pelo sistema, com o nome exibido na tela.
// Ao criar uma ação nova em alguma rota, acrescente-a aqui.
export const ACOES = {
  LOGIN: { nome: "Login", categoria: "ACESSO" },
  SENHA_DEFINITIVA_CRIADA: { nome: "Senha definitiva criada", categoria: "ACESSO" },
  SENHA_ALTERADA: { nome: "Senha alterada", categoria: "ACESSO" },
  SENHA_REDEFINIDA_POR_EMAIL: { nome: "Senha redefinida por e-mail", categoria: "ACESSO" },
  USUARIO_BLOQUEADO: { nome: "Bloqueio por senha errada", categoria: "ACESSO" },

  TAREFA_CRIADA: { nome: "Tarefa criada", categoria: "TAREFAS" },
  TAREFA_EDITADA: { nome: "Tarefa editada", categoria: "TAREFAS" },
  TAREFA_STATUS: { nome: "Status alterado", categoria: "TAREFAS" },
  // Descartar e reabrir não existem mais (23/12/2026); ficam aqui para os registros antigos.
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

// Código desconhecido (ex.: ação antiga renomeada) aparece com o próprio código.
export const nomeDaAcao = (codigo) => ACOES[codigo]?.nome ?? codigo;
export const categoriaDaAcao = (codigo) => ACOES[codigo]?.categoria ?? null;
