# Testes da API (etapa 6)

Coleção do Postman que testa todas as rotas da API do Checklist TI: 93 requisições e 168 verificações.

| Arquivo | Para que serve |
|---|---|
| `Checklist-TI.postman_collection.json` | As requisições e os testes |
| `Checklist-TI-local.postman_environment.json` | Endereço da API e login do Administrador |
| `foto-teste.jpg` | Foto enviada no teste de upload |
| `arquivo-invalido.jpg` | Texto com extensão .jpg, que a API deve recusar |

## O que a coleção testa (rode sempre na ordem)

0. **Preparação e login**: recusas sem login, login inválido e login do Administrador.
1. **Usuários**: prepara os usuários de teste `api.tecnico` e `api.consulta`, testa cadastro, edição, perfil e as regras do Administrador.
2. **Técnico**: senha temporária, senha definitiva e "Alterar minha senha".
3. **Tarefas**: criar, buscar, filtrar, editar, status, etapas, atualizações com foto, descartar e reabrir.
4. **Consulta**: só leitura (as alterações dão 403) e bloqueio após 5 senhas erradas.
5. **Administrador**: registro de ações, exclusão da tarefa (e da foto), desbloqueio, desativação e recuperação de senha.

## Antes de rodar

- O backend precisa estar rodando (`npm run dev`, na pasta `Backend`).
- O Administrador usado no teste precisa já ter a senha definitiva (ter entrado uma vez e criado a senha).

## Como rodar pelo terminal (sem instalar nada)

Com o backend rodando, abra **outro** terminal (PowerShell) e rode, a partir da pasta `Backend`:

```powershell
cd testes-api
$s = Read-Host "Senha do suporte" -AsSecureString
npx newman@6 run Checklist-TI.postman_collection.json -e Checklist-TI-local.postman_environment.json --env-var "adminSenha=$([System.Net.NetworkCredential]::new('', $s).Password)" --working-dir .
```

- No `Read-Host`, o texto entre aspas é só a pergunta exibida: **não troque pela senha**. A senha é digitada
  depois, quando o terminal pedir (aparecem só asteriscos). Assim ela não fica no histórico do terminal.
- Na primeira vez o npx pergunta se pode baixar o newman: responda `y`.
- Resultado esperado, na tabela do final: `requests 93` e `assertions 168`, com `0` na coluna `failed`.
- Ao terminar, feche esse terminal (apaga a variável `$s` com a senha).

## Como rodar no Postman

1. **Importar**: no Postman, clique em **Import** e arraste os dois arquivos `.json` desta pasta.
2. **Ambiente**: no canto superior direito, escolha **Checklist TI - local**. Abra o ambiente e preencha
   `adminSenha` com a senha do Administrador (`adminLogin` já vem como `suporte`). Salve.
3. **Pasta dos arquivos**: em **Settings → General → Working directory**, escolha esta pasta (`testes-api`).
   É de onde o Postman pega `foto-teste.jpg` e `arquivo-invalido.jpg`.
4. **Rodar**: clique com o botão direito na coleção **Checklist TI - API** → **Run collection** → **Run**.
   Não mude a ordem nem desmarque requisições: uma usa o resultado da outra.

Resultado esperado: todas as verificações verdes.

## Bom saber

- **Senha do Administrador errada**: a execução para logo no login, com uma única tentativa errada.
  Mesmo assim, 5 tentativas erradas seguidas bloqueiam o Administrador. Para o principal, `npm run admin:senha` gera uma senha nova.
- **Limite de tentativas**: cada execução tem 9 logins recusados de propósito. O backend aceita 20 por computador a cada
  15 minutos, então dá para rodar 2 vezes seguidas. Para rodar mais, aguarde 15 minutos ou reinicie o backend.
- **O que fica no banco**: os usuários `api.tecnico` e `api.consulta`, desativados (são reaproveitados na próxima execução),
  e as ações no registro. A tarefa de teste e a foto são excluídas no fim. Os números das tarefas de teste não voltam a ser usados.
- **Ao mudar uma rota**: ajuste a requisição no Postman e exporte a coleção (**Export → Collection v2.1**) por cima deste arquivo.
- **Thunder Client / Insomnia**: importam esta coleção e servem para enviar requisições avulsas, mas os scripts
  de teste são do Postman e podem não funcionar neles. Para a execução completa, use o terminal (newman) ou o Postman.
