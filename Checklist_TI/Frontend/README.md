# Checklist TI – Frontend

React 19 + Vite. O código (pastas, componentes, classes CSS) está em inglês; os textos das telas e as URLs, em português.

## Rodar em desenvolvimento

1. Suba o backend: `cd ../Backend` e `npm run dev` (porta 3333).
2. Em outro terminal, nesta pasta: `npm run dev` e abra http://localhost:5173.

O Vite repassa tudo o que começa com `/api` para o backend, então o cookie de sessão funciona sem CORS.

Outros comandos: `npm run lint` (ESLint) e `npm run build` (gera a pasta `dist/`, que o backend vai servir na etapa 10).

## Estrutura de `src/`

| Pasta | O que tem |
| --- | --- |
| `components/` | Peças reutilizáveis: `Navbar`, `UserMenu`, `ThemeToggle`, `Button`, `Loading`, `Spinner`, `PageHeader`, os layouts e as proteções de rota |
| `pages/` | Uma tela por arquivo (`LoginPage`, `TasksPage`, `TaskPage`...) |
| `styles/` | Um `.css` por componente ou tela; `global.css` tem as cores dos dois temas |
| `contexts/` | `AuthProvider` (quem está logado) e `ThemeProvider` (tema escolhido) |
| `hooks/` | `useAuth`, `useTheme`, `useDocumentTheme` |
| `services/api.js` | Chamadas à API; os erros viram `ApiError` com a mensagem do backend |
| `constants/roles.js` | Perfis (`ADMIN`, `TECNICO`, `CONSULTA`) e quem acessa o quê |

## Rotas

| URL | Quem acessa |
| --- | --- |
| `/login` | Quem não está logado (sem navbar, tema claro) |
| `/criar-senha` | Quem entrou com senha temporária: fica preso aqui até criar a definitiva |
| `/redefinir-senha?token=...` | Link do e-mail de recuperação |
| `/`, `/tarefas/:taskNumber`, `/alterar-senha` | Qualquer usuário logado |
| `/tarefas/nova` | Administrador e Técnico |
| `/usuarios`, `/registro` | Administrador |

As proteções (`ProtectedRoute`, `GuestOnlyRoute`, `PasswordChangeRoute`) só organizam as telas: quem garante as permissões é o backend, em cada chamada.

## Temas

- As cores ficam em variáveis CSS (`--color-bg`, `--color-text`...) em `styles/global.css`, uma lista para `[data-theme='light']` e outra para `[data-theme='dark']`.
- A escolha fica no `localStorage`, chave `portal-tema` (`light` ou `dark`). Um script no `index.html` aplica o tema antes de o React desenhar a página, para ela não piscar.
- `AppLayout` pinta a página com o tema escolhido; `PublicLayout` (login e senhas) sempre com o claro.
