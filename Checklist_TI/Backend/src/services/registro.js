// Registro de ações (quem fez o quê e quando).
// A etapa 5 acrescenta a rota de consulta; aqui fica só a gravação.
// Nunca incluir senhas ou tokens na descrição.
import { prisma } from "../lib/prisma.js";

// `cliente` permite gravar dentro de uma transação (prisma.$transaction).
export function registrarAcao({ acao, descricao, usuarioId, alvoTipo = null, alvoId = null }, cliente = prisma) {
  return cliente.registroAcao.create({
    data: { acao, descricao, usuarioId, alvoTipo, alvoId },
  });
}
