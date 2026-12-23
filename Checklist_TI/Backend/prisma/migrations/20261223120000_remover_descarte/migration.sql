-- Remove o descarte (decisão de 23/12/2026): a tarefa passa a ser excluída direto.
-- Se existir tarefa descartada ou histórico de descarte/reabertura, a conversão dos tipos
-- falha e nada é alterado: é preciso decidir antes o que fazer com esses dados.
BEGIN;

-- AlterEnum
CREATE TYPE "Status_new" AS ENUM ('A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDA');
ALTER TABLE "Tarefa" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Tarefa" ALTER COLUMN "status" TYPE "Status_new" USING ("status"::text::"Status_new");
ALTER TYPE "Status" RENAME TO "Status_old";
ALTER TYPE "Status_new" RENAME TO "Status";
DROP TYPE "Status_old";
ALTER TABLE "Tarefa" ALTER COLUMN "status" SET DEFAULT 'A_FAZER';

-- AlterEnum
CREATE TYPE "TipoAtualizacao_new" AS ENUM ('CRIADA', 'NOTA', 'STATUS', 'ETAPA', 'EDICAO');
ALTER TABLE "Atualizacao" ALTER COLUMN "tipo" TYPE "TipoAtualizacao_new" USING ("tipo"::text::"TipoAtualizacao_new");
ALTER TYPE "TipoAtualizacao" RENAME TO "TipoAtualizacao_old";
ALTER TYPE "TipoAtualizacao_new" RENAME TO "TipoAtualizacao";
DROP TYPE "TipoAtualizacao_old";

-- AlterTable
ALTER TABLE "Tarefa" DROP COLUMN "motivoDescarte";

COMMIT;
