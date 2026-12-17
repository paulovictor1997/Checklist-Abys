-- CreateTable
CREATE TABLE "TarefaEquipe" (
    "tarefaId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,

    CONSTRAINT "TarefaEquipe_pkey" PRIMARY KEY ("tarefaId","usuarioId")
);

-- CreateIndex
CREATE INDEX "TarefaEquipe_usuarioId_idx" ON "TarefaEquipe"("usuarioId");

-- AddForeignKey
ALTER TABLE "TarefaEquipe" ADD CONSTRAINT "TarefaEquipe_tarefaId_fkey" FOREIGN KEY ("tarefaId") REFERENCES "Tarefa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TarefaEquipe" ADD CONSTRAINT "TarefaEquipe_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
