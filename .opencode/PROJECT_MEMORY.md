# Project Memory

## Visão técnica atual

- Projeto FlowForge — série de 26 prompts; **Prompt 14 de 26 implementado (alterações no working tree, aguardando commit `feat: persist workflow graph`)**; Prompt 13 commitado (`15fc193 feat: add workflow node configuration`); HEAD verificado em `15fc193`; verificar `git status` antes de assumir o estado do repositório.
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

- **Prompt 11 (Visual Editor Base) concluído e commitado — HEAD `79a932a` ("feat: add visual workflow editor foundation").**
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
  - Nós/edges/conexões ficaram para o **Prompt 12**, já entregues abaixo.
- **Prompt 12 (nodes + conexões do editor) concluído e commitado — `17228f1` (`feat: add workflow nodes and connections`).**
  - Primeira camada interativa do editor em `/workflows/[id]/editor`: **nodes e conexões exclusivamente em memória** (o Prompt 11 continua sendo a fundação da rota).
  - **4 tipos visuais** (`node.type` estável): Gatilho Manual (`manualTrigger`), Gatilho Webhook (`webhookTrigger`), Requisição HTTP (`httpRequest`) e Condição (`condition`) — apenas blocos visuais: sem disparo manual, sem endpoint webhook, sem chamada HTTP real, sem condição executável, sem configuração e sem credenciais.
  - **Handles**: gatilhos = só saída; HTTP/Condição = entrada + saída (`HANDLE_IN`/`HANDLE_OUT`).
  - **Arquivos novos** em `frontend/components/editor/`: `flow-node-types.ts` (catálogo dos 4 tipos), `flow-rules.ts` (funções puras: `createNode` com `crypto.randomUUID`, `validateConnection`, `createEdgeId` determinístico, `removeElements` com remoção de edges incidentes, `describeRemoval`, `createInitialGraph` vazio), `flow-rules.test.ts` (**27 testes**) e `node-components.tsx` (componentes de node + `nodeTypes`).
  - **Arquivos modificados**: `editor-canvas.tsx` (`nodeTypes`, `isValidConnection`, `deleteKeyCode={["Delete"]}`), `editor-workspace.tsx` (`useNodesState`/`useEdgesState`, `onConnect`, botão "Remover", aviso "Alterações nesta etapa não são salvas.", foco/announce após remoção), `node-library.tsx` (biblioteca funcional: 4 botões acessíveis com `aria-label` "Adicionar …") e `editor-flow.css` (estilos dos nodes + `focus-visible` próprio).
  - **Biblioteca** por botão (sem drag-and-drop, sem adição automática); drawer `< lg` e coluna estática `≥ lg` preservados do Prompt 11.
  - **Regras locais de conexão**: sem self-loop; sem duplicidade (comparada por campos, não por id); sem conexão entrando em gatilho; ids de edge únicos e determinísticos; tipo desconhecido rejeitado (guard `Object.hasOwn`); ao remover node, edges incidentes (nos dois sentidos) são removidas.
  - **Remoção**: botão "Remover" explícito (desabilitado sem seleção) + tecla `Delete`; foco devolvido ao canvas com anúncio `aria-live` (`describeRemoval`).
  - **Estado só em memória**: sem `localStorage`/`sessionStorage`, sem autosave, sem graph API — recarregar a página volta o canvas vazio (aviso de "não salvas" visível).
  - **Acessibilidade**: `aria-label` na biblioteca e no canvas, `role="status"`/`aria-live`, `focus-visible` dos nodes, distinção por ícone + texto (nunca só cor).
  - **Validações**: lint OK, tsc OK, **64 testes frontend** (Vitest) OK (37 anteriores + 27 novos), build OK; **Reviewer APROVADO — 0 BLOCKER / 0 MAJOR / 0 MINOR** (3 MINOR anteriores corrigidos).
  - **Validação visual Playwright PARCIAL**: confirmados no navegador editor carregado, canvas inicialmente vazio, biblioteca com os 4 tipos, adição dos 4 nodes, seleção, botão "Remover" habilitado com seleção e aviso "Alterações nesta etapa não são salvas." visível; **não verificados em tela** (cobertos por testes unitários + revisão de código): movimentação de nodes, criação de conexões pelo canvas, bloqueios visuais de self-loop/duplicidade/entrada em gatilho, remoção de edges/nodes pela UI e responsividade.
  - **Backend não alterado; nenhuma migration nova.** Documentação atualizada: `docs/frontend.md`, `frontend/README.md`, `README.md`.
  - **Seguem NÃO implementados**: configuração de nodes **agora existe em memória (Prompt 13)**; **persistência do grafo (Prompt 14)**, **validação global (Prompt 15)** e **engine (prompts finais)** seguem não implementados.
- **Prompt 13 (painel de configuração local dos nodes) concluído e commitado — `15fc193` (`feat: add workflow node configuration`).**
  - Painel de configuração local dos **4 tipos de nodes**, tudo **em memória** (mesmo estado `useNodesState` do Prompt 12).
  - **Decisões técnicas**:
    - `FlowNodeData` é uma **union discriminada por `type`** (`label` + campos específicos por tipo).
    - Constantes: `HTTP_METHODS`, `CONDITION_OPERATORS`, `DEFAULT_TIMEOUT_MS=30000`, `MAX_TIMEOUT_MS=300000`, `MAX_HEADER_COUNT=50`.
    - Funções **puras** em `flow-rules.ts`: `getDefaultConfig`, `updateNodeConfig` (imutável), 4 validadores + dispatcher `validateNodeConfig`.
    - `createNode` passou a usar `getDefaultConfig`.
    - Painel `node-properties-panel.tsx`: seleção de nodes **derivada** de `nodes.find(n => n.selected)` (sem estado duplicado); coluna `≥ lg` / drawer `< lg` **exclusivo** com a biblioteca.
    - Validações locais **no blur** com `role="alert"` / `aria-invalid` / `aria-describedby`; **nunca desabilita edição**.
    - Condição inclui **descrição opcional**; operadores exibidos em **PT-BR**.
  - **Funcionalidades reais**: editar nome, descrição, método, URL, headers (chave-valor), timeout, campo, operador e valor conforme o tipo; `label` reflete no card; remoção do node limpa o painel.
  - **Testes**: **97 totais** (64 baseline + 33 novos em `flow-rules-config.test.ts`). Reviewer **0 BLOCKER / 0 MAJOR / 0 MINOR**. **Validação visual CONFIRMADA no navegador** (painel, edição, erro URL, remoção, Condição, drawer mobile, aviso de não salvas).
  - **Limitações**: sem persistência (perda ao reload), sem execução/engine/credentials, **backend intocado**, validação **local ≠ global** (fica para o Prompt 15).
  - **Arquivos**: novos `node-properties-panel.tsx`, `flow-rules-config.test.ts`; modificados `flow-node-types.ts`, `flow-rules.ts`, `editor-workspace.tsx`, `editor-header.tsx`, `page.tsx`, `flow-rules.test.ts`; docs (`docs/frontend.md`).
  - **Mensagem de commit proposta**: `feat: add workflow node configuration.`
  - **Próximo**: **Prompt 14** (persistência do grafo — graph API).
- **Prompt 10 (auth frontend + CRUD de workflows + dashboard real) concluído e validado.**
  - Validações do frontend confirmadas nesta gravação: 37/37 testes Vitest passando; lint/tsc/build reportados OK.
  - Backend reportado: 102 testes passando, 0 falhas.
- Observação de Git ao atualizar esta memória (verificada com `git status`/`git log`): Prompt 10 commitado (`a7d57f9 feat: add frontend authentication and workflow management`); Prompt 11 commitado (`79a932a feat: add visual workflow editor foundation`); **Prompt 12 commitado** (`17228f1 feat: add workflow nodes and connections`); HEAD em `58714be chore: ignore playwright mcp artifacts` (do `.gitignore`); **Prompt 13 ainda NÃO commitado** — alterações no working tree aguardando commit com a mensagem proposta `feat: add workflow node configuration.` Verificar `git status` antes de assumir qualquer estado de commit — o working tree pode conter alterações de etapas posteriores.
- **Escopo conscientemente NÃO implementado até aqui**: **nodes/conexões (Prompt 12) e configuração de nodes em memória (Prompt 13) entregues**; **persistência do grafo (Prompt 14), validação global do workflow (Prompt 15) e engine de execução seguem não implementados**, execuções/credentials/settings funcionais (apenas placeholders honestos), UI de versions, webhooks.

## Dívidas técnicas conscientes

- `isAbortError` duplicado em 4 lugares (`lib/api/client.ts` + telas dashboard/workflows/workflows-[id]) — extrair para `lib/utils/abort.ts` num prompt futuro.
- `AuthField` reutilizado fora do domínio auth (ex.: `workflow-form-dialog`) — genéricar para `FormField`.
- Aviso pós-cadastro em `/login` lido via `window.location.search` (evita Suspense de `useSearchParams`).
- Lighthouse autenticado e testes E2E (Playwright já em devDependencies) nunca executados — exigem sessão válida + backend no ar.

## Decisões substituídas

- Nenhuma registrada até o momento.

## Prompt 14 — Persistência do grafo (Graph Persistence)

- Prompt 14: Graph Persistence (retomado após interrupção no Gate 12, Gate 13 ainda pendente).
- Contratos REST implementados: endpoints para salvar e recarregar grafo (nodes, edges, posições, configurações).
- Persistência: nodes, edges, posições e configurações no grafo do workflow.
- Estratégia de versionamento DRAFT para versões não ativas.
- Proteção de ownership (verificação de usuário antes de salvar).
- Validações e tratamento de erros (JSON malformado, grafo vazio, conflito de versão).
- Testes: Backend 131/131 aprovados; Frontend 113/113 aprovados.
- Validação funcional: salvar e recarregar confirmados no navegador.
- Limitação observada: criação da conexão entre nodes ocorre via callback no teste automatizado, sem confirmação visual do arraste manual (drag manual não verificado em Playwright).
- Nenhum push ou deploy realizado.
- Estado final: Gate 12 (memória) concluído; Gate 13 (commit) em andamento; commit final esperado: `feat: persist workflow graph` na branch master.
