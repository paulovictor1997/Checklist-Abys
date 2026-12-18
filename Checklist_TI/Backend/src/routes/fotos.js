// Entrega das fotos: GET /api/fotos/:id, somente para usuários logados (todos os perfis,
// porque todos podem ver o histórico das tarefas). A pasta de fotos não é pública:
// o arquivo só sai por esta rota, depois de conferir a sessão.
import { Router } from "express";
import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { exigirLogin } from "../middlewares/autenticacao.js";
import { naoEncontrado } from "../utils/erros.js";

export const rotasFotos = Router();

rotasFotos.use(exigirLogin);

rotasFotos.get("/:id", async (req, res) => {
  const foto = await prisma.foto.findUnique({ where: { id: req.params.id }, select: { caminho: true } });
  if (!foto) throw naoEncontrado("Foto não encontrada.");

  await new Promise((resolve, reject) => {
    res.sendFile(
      foto.caminho,
      {
        root: config.pastaFotos, // o "send" recusa caminhos que tentem sair desta pasta
        dotfiles: "deny",
        headers: {
          "Content-Disposition": "inline",
          "X-Content-Type-Options": "nosniff",
          // A foto nunca muda depois de enviada. "private": só o navegador do usuário guarda cópia.
          "Cache-Control": "private, max-age=86400",
        },
      },
      (erro) => {
        if (!erro) return resolve();
        // Conexão fechada pelo navegador no meio do envio: não há mais o que responder.
        if (res.headersSent) return resolve();
        // 404: arquivo sumiu do disco. 403: caminho recusado pelo "send" (fora da pasta).
        if (erro.code === "ENOENT" || (erro.status >= 400 && erro.status < 500)) {
          console.error(`Arquivo da foto ${req.params.id} indisponível (${erro.status ?? erro.code}): ${foto.caminho}`);
          return reject(naoEncontrado("O arquivo desta foto não foi encontrado no servidor."));
        }
        reject(erro);
      },
    );
  });
});
