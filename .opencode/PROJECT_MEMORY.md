# Project Memory

## Visão técnica atual

- Projeto FlowForge — série de 26 prompts; **Prompt 10 de 26 concluído**.
- Monorepo com dois apps (frontend/backend) e infra local via Docker Compose.

## Stack e arquitetura

- **Frontend** (`frontend/`): Next.js 16 (App Router, 16.3.5) + TypeScript + React 19 + Tailwind v4; testes com Vitest 4. Scripts: `dev`, `build`, `lint` (eslint), `test` (vitest run).
- **Backend** (`backend/`): Java 21 + Spring Boot (web, validation, data-jpa, security/oauth2-resource-server) + Flyway + PostgreSQL. Build via Maven (`pom.xml`).
- **Infra** (`docker-compose.yml` na raiz): PostgreSQL 17 em `localhost:5433` e RabbitMQ (management em 15672).
  - A porta **5432 é o PostgreSQL nativo do Windows — NÃO TOCAR**; 5433 existe justamente para evitar conflito.
  - RabbitMQ é **somente infraestrutura**: não há integração funcional no backend (nenhuma referência a AMQP/Rabbit no código Java).
- Variáveis de ambiente do frontend: `NEXT_PUBLIC_API_URL` (obrigatória). Backend: `FLOWFORGE_JWT_SECRET` (nome apenas; valor nunca persistir aqui).

## Identidade visual

- Dark theme `#08080c`, accent `#00d4aa` (contraste AAA 10.47:1, documentado em `frontend/app/globals.css`).
- Sem bibliotecas de componentes/visuais — UI construída com Tailwind + componentes próprios.

## Decisões de auth (Prompt 10)

- **JWT HS256, validade 24h (`app.jwt.expiry-seconds=86400`), sem refresh token.**
- Token armazenado em **`sessionStorage`** (`frontend/lib/auth/token.ts`). Decisão deliberada:
  - escopo por aba e expira ao fechar o navegador;
  - imune a CSRF;
  - risco de XSS assumido com a mitigação "nunca expor o token" (token só no header `Authorization`, nunca em URL/log/mensagem de erro).
- **Rejeitados para o MVP**: `localStorage` e cookie `httpOnly` via BFF.
- **Sem logout server-side** — backend é stateless; logout é puramente lógico no cliente.
- Acessos a `sessionStorage` protegidos por `typeof window` para não quebrar SSR/testes.

## API client e chamadas (frontend)

- Cliente HTTP centralizado e único em `frontend/lib/api/client.ts`; nenhuma chamada `fetch` espalhada pelas telas.
- `NEXT_PUBLIC_API_URL` é obrigatória **sem default** — URL ausente é erro de configuração explícito.
- Handler global **único de 401**, registrado pelo `AuthProvider` (logout lógico) e anulado no unmount.
- Erros de rede = status `0` e **não destroem a sessão**.
- Chamadas autenticadas são client-side porque o token vive em `sessionStorage`; layouts permanecem Server Components.
- Contratos reais do backend documentados em `frontend/lib/api/endpoints.ts` — **as telas nunca montam URLs nem bodies**; só chamam as funções tipadas.

## Contratos importantes

- `GET /api/workflows` — paginação com clamp nos dois lados: `page` (default 0, nunca negativo) e `size` (default 20, clamp [1, 100]).
- Ordenação **FIXA** do servidor: `updatedAt DESC, id ASC` (desempate determinístico). **Sort do cliente é ignorado** (`WorkflowController.LIST_SORT`) — evita 500 por propriedade inexistente.
- Payload de criação/edição de workflow é **apenas** `{ name, description? }`; `status` e `userId` são derivados do servidor e proibidos por construção.
- `POST /api/auth/register` retorna 201 e **não autentica** (sem token); login é passo separado.
- **404 uniforme** para recurso inexistente OU de outro usuário (`ResourceNotFoundException`, anti-enumeration/anti-IDOR) — vale para workflows, versions e credentials.
- **409** em: delete de workflow com execuções (FK RESTRICT), e-mail duplicado, conflito de versão e publicação de versão já ACTIVE. **204** em delete de workflow.
- **Dashboard usa exclusivamente `totalElements`** do payload paginado como total global. **Não existem endpoints de métricas agregadas** — nunca derivar contagens por status a partir de páginas parciais.

## Restrições e convenções

- Nunca usar/conflitar a porta 5432 (PostgreSQL nativo do Windows); o ambiente do backend aponta para 5433.
- Não persistir em memória: valores de `FLOWFORGE_JWT_SECRET`, credenciais, connection strings ou conteúdo de `.env`.
- O backend não expõe métricas agregadas; qualquer tela que precise de totais deve usar `totalElements`.

## Estado da série de prompts

- **Prompt 11 (Visual Editor Base) concluído — alterações no working tree, aguardando commit.**
  - Dependência `@xyflow/react` `^12.12.0` adicionada ao frontend.
  - Rota criada: `/workflows/[id]/editor`.
  - Componentes do editor (`frontend/components/editor/`): canvas, header, workspace, node library placeholder e CSS (`editor-canvas.tsx`, `editor-header.tsx`, `editor-workspace.tsx`, `node-library.tsx`, `editor-flow.css`).
  - `ReactFlowProvider` escopado somente no editor (não global).
  - `nodes = []` e `edges = []` **intencionalmente vazios** — nenhuma aresta/nó funcional nesta etapa.
  - `Controls` e `Background` presentes no canvas.
  - Node Library placeholder: drawer em telas `< lg`, coluna estática em telas `>= lg`.
  - Ação "Abrir editor" adicionada na página de detalhe do workflow.
  - Reorganização do route group `(pages)` para permitir largura total ao editor: container `max-w-6xl` migrou do layout raiz do app para `frontend/app/(app)/(pages)/layout.tsx`.
  - Validações Gate 1 e finais: lint OK, tsc OK, 37 testes frontend (Vitest) OK, build OK; regressão de backend 102/102 testes OK.
  - Validação visual iniciada mas não concluída dentro do timebox — tratada como **limitação não bloqueante** (escopo estrutural verificado, sem regressão detectada).
  - Documentação atualizada: `docs/frontend.md`, `frontend/README.md`, `README.md`.
  - Re-review: APROVADO COM CORREÇÕES (4 MINOR), correções aplicadas e re-review das correções APROVADO — foco no fechamento da Node Library, z-index, export named e title na descrição.
  - **Seguem NÃO implementados** (escopo dos prompts 12+): nós funcionais, conexões/edges, configuração, persistência, validação e engine.
- **Prompt 10 (auth frontend + CRUD de workflows + dashboard real) concluído e validado.**
  - Validações do frontend confirmadas nesta gravação: 37/37 testes Vitest passando; lint/tsc/build reportados OK.
  - Backend reportado: 102 testes passando, 0 falhas.
- Observação de Git ao atualizar esta memória (verificada com `git status`/`git log`): Prompt 10 commitado (`a7d57f9 feat: add frontend authentication and workflow management`); as alterações do **Prompt 11 estavam ainda no working tree, não commitadas**. Verificar `git status` antes de assumir qualquer estado de commit.
- **Escopo conscientemente NÃO implementado até aqui**: base do editor visual entregue no Prompt 11 (canvas estrutural vazio, sem nodes/conexões funcionais), engine de execução, execuções/credentials/settings funcionais (apenas placeholders honestos), UI de versions, webhooks.

## Dívidas técnicas conscientes

- `isAbortError` duplicado em 4 lugares (`lib/api/client.ts` + telas dashboard/workflows/workflows-[id]) — extrair para `lib/utils/abort.ts` num prompt futuro.
- `AuthField` reutilizado fora do domínio auth (ex.: `workflow-form-dialog`) — genéricar para `FormField`.
- Aviso pós-cadastro em `/login` lido via `window.location.search` (evita Suspense de `useSearchParams`).
- Lighthouse autenticado e testes E2E (Playwright já em devDependencies) nunca executados — exigem sessão válida + backend no ar.

## Decisões substituídas

- Nenhuma registrada até o momento.
