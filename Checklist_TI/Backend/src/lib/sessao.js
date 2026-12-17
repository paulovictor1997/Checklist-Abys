// Sessão com cookie httpOnly guardada no PostgreSQL (express-session + connect-pg-simple).
// Regras da documentação: cookie httpOnly e SameSite=Lax, expira após 8 horas sem uso.
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import { config } from "../config.js";

const OITO_HORAS_MS = 8 * 60 * 60 * 1000;

export const NOME_COOKIE = "checklist.sid";

const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 5 });

const PgStore = connectPgSimple(session);

export const middlewareSessao = session({
  name: NOME_COOKIE,
  secret: config.segredoSessao,
  store: new PgStore({
    pool,
    tableName: "session",
    // A tabela já foi criada pela migração do Prisma (model Session).
    createTableIfMissing: false,
  }),
  resave: false,
  saveUninitialized: false,
  // rolling: cada requisição renova o prazo, então as 8 horas contam a partir do último uso.
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: config.cookieSeguro,
    maxAge: OITO_HORAS_MS,
  },
});

// Encerra as sessões abertas de um usuário (ao desativar, redefinir a senha etc.).
// `exceto` mantém a sessão atual, quando o próprio usuário troca a senha.
export async function encerrarSessoesDoUsuario(usuarioId, exceto = null) {
  await pool.query(
    `DELETE FROM "session" WHERE sess->>'usuarioId' = $1 AND ($2::text IS NULL OR sid <> $2)`,
    [usuarioId, exceto],
  );
}

export async function fecharPoolSessao() {
  await pool.end();
}

// Versões em Promise dos métodos de callback do express-session.
export function regenerarSessao(req) {
  return new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
}

export function salvarSessao(req) {
  return new Promise((resolve, reject) => req.session.save((e) => (e ? reject(e) : resolve())));
}

export function destruirSessao(req) {
  return new Promise((resolve, reject) => req.session.destroy((e) => (e ? reject(e) : resolve())));
}
