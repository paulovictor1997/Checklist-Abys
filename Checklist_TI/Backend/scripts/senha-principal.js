// Gera uma nova senha temporária para o administrador principal e o desbloqueia.
// Rodar no servidor com: npm run admin:senha
//
// Serve para quando o principal perde o acesso (senha temporária vencida, bloqueio por
// tentativas ou esquecimento): pelas regras, nenhum outro administrador pode alterá-lo.
// A senha aparece uma única vez neste terminal e vale 48 horas.
import { prisma } from "../src/lib/prisma.js";
import { encerrarSessoesDoUsuario, fecharPoolSessao } from "../src/lib/sessao.js";
import { registrarAcao } from "../src/services/registro.js";
import { prepararSenhaTemporaria } from "../src/utils/senhas.js";

async function main() {
  const principal = await prisma.usuario.findFirst({ where: { principal: true } });
  if (!principal) {
    console.log("Não existe administrador principal. Rode o seed: npm run db:seed");
    process.exitCode = 1;
    return;
  }

  const { senha, dados } = await prepararSenhaTemporaria();
  await prisma.$transaction(async (tx) => {
    await tx.usuario.update({ where: { id: principal.id }, data: { ...dados, ativo: true } });
    await registrarAcao(
      {
        acao: "USUARIO_SENHA_REDEFINIDA",
        descricao: `Senha do administrador principal "${principal.login}" redefinida pelo servidor (script de manutenção).`,
        usuarioId: principal.id,
        alvoTipo: "Usuario",
        alvoId: principal.id,
      },
      tx,
    );
  });
  await encerrarSessoesDoUsuario(principal.id);

  console.log("Nova senha temporária do administrador principal:");
  console.log(`  Login: ${principal.login}`);
  console.log(`  Senha temporária: ${senha}`);
  console.log("  Ela vale 48 horas e será trocada no primeiro acesso. Guarde-a agora: ela não é exibida de novo.");
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => Promise.allSettled([prisma.$disconnect(), fecharPoolSessao()]));
