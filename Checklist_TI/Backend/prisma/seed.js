// Cria o administrador principal inicial (ordem de construção, etapa 1).
// Rodar com: npx prisma db seed
// A senha temporária aparece uma única vez neste terminal e vale 48 horas.
import { prisma } from "../src/lib/prisma.js";
import { prepararSenhaTemporaria } from "../src/utils/senhas.js";

const ADMIN = {
  nome: "Suporte",
  login: "suporte",
  email: "suporte@abys.com.br",
};

async function main() {
  const principal = await prisma.usuario.findFirst({ where: { principal: true } });
  if (principal) {
    console.log(`Já existe um administrador principal (login: ${principal.login}). Nada foi alterado.`);
    return;
  }

  const existente = await prisma.usuario.findFirst({
    where: { OR: [{ login: ADMIN.login }, { email: ADMIN.email }] },
  });
  if (existente) {
    console.log(`O login ou e-mail do administrador já está em uso (login: ${existente.login}). Nada foi alterado.`);
    return;
  }

  const { senha, dados } = await prepararSenhaTemporaria();

  await prisma.$transaction(async (tx) => {
    const admin = await tx.usuario.create({
      data: { ...ADMIN, perfil: "ADMIN", principal: true, ...dados },
    });
    await tx.registroAcao.create({
      data: {
        acao: "USUARIO_CRIADO",
        descricao: `Administrador principal "${admin.login}" criado pela instalação inicial.`,
        alvoTipo: "Usuario",
        alvoId: admin.id,
        usuarioId: admin.id,
      },
    });
  });

  console.log("Administrador principal criado.");
  console.log(`  Login: ${ADMIN.login}`);
  console.log(`  Senha temporária: ${senha}`);
  console.log("  Ela vale 48 horas e será trocada no primeiro acesso. Guarde-a agora: ela não é exibida de novo.");
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
