// Aplicação Express (separada do server.js para poder ser usada em testes).
import express from "express";
import { config } from "./config.js";
import { middlewareSessao } from "./lib/sessao.js";
import { rotaNaoEncontrada, tratarErros } from "./middlewares/erros.js";
import { rotasAuth } from "./routes/auth.js";
import { rotasFotos } from "./routes/fotos.js";
import { rotasRegistro } from "./routes/registro.js";
import { rotasTarefas } from "./routes/tarefas.js";
import { rotasUsuarios } from "./routes/usuarios.js";

export const app = express();

app.disable("x-powered-by");
// Necessário quando houver Nginx/IIS na frente, para o limite por IP ver o IP real.
app.set("trust proxy", config.trustProxy);

app.use(express.json({ limit: "100kb" }));
app.use(middlewareSessao);

app.get("/api/saude", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", rotasAuth);
app.use("/api/usuarios", rotasUsuarios);
app.use("/api/tarefas", rotasTarefas);
app.use("/api/fotos", rotasFotos);
app.use("/api/registro", rotasRegistro);

app.use("/api", rotaNaoEncontrada);
app.use(tratarErros);
