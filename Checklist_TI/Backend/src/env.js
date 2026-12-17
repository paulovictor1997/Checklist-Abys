// Carrega o Backend/.env pelo caminho do próprio arquivo, e não pela pasta de onde o
// processo foi iniciado (o PM2 ou um script podem rodar a partir de outra pasta).
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
