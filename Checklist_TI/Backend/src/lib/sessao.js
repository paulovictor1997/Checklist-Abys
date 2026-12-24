import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import { config } from "../config.js";

const OITO_HORAS_MS = 8 * 60 * 60 * 1000;

export const NOME_COOKIE = "checklist.sid";

const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 5 });

pool.on("error", (erro) => {
  console.error(`Conexão com o banco perdida: ${erro.message}`);
});

const PgStore = connectPgSimple(session);

export const middlewareSessao = session({
  name: NOME_COOKIE,
  secret: config.segredoSessao,
  store: new PgStore({
    pool,
    tableName: "session",
    createTableIfMissing: false,
  }),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: config.cookieSeguro,
    maxAge: OITO_HORAS_MS,
  },
});

export async function encerrarSessoesDoUsuario(usuarioId, exceto = null) {
  await pool.query(`DELETE FROM "session" WHERE sess->>'usuarioId' = $1 AND ($2::text IS NULL OR sid <> $2)`, [
    usuarioId,
    exceto,
  ]);
}

export async function fecharPoolSessao() {
  await pool.end();
}

export function regenerarSessao(req) {
  return new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
}

export function salvarSessao(req) {
  return new Promise((resolve, reject) => req.session.save((e) => (e ? reject(e) : resolve())));
}

export function destruirSessao(req) {
  return new Promise((resolve, reject) => req.session.destroy((e) => (e ? reject(e) : resolve())));
}
