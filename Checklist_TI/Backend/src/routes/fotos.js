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
        root: config.pastaFotos,
        dotfiles: "deny",
        headers: {
          "Content-Disposition": "inline",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, max-age=86400",
        },
      },
      (erro) => {
        if (!erro) return resolve();
        if (res.headersSent) return resolve();
        if (erro.code === "ENOENT" || (erro.status >= 400 && erro.status < 500)) {
          console.error(`Arquivo da foto ${req.params.id} indisponível (${erro.status ?? erro.code}): ${foto.caminho}`);
          return reject(naoEncontrado("O arquivo desta foto não foi encontrado no servidor."));
        }
        reject(erro);
      },
    );
  });
});
