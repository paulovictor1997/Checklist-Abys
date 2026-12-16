// Instância única do Prisma Client para todo o backend.
// No Prisma 7 a conexão com o PostgreSQL passa pelo adaptador @prisma/adapter-pg.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
