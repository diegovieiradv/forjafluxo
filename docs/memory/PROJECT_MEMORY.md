# Project Memory — Forja Fluxo (FlowForge)

**Fonte canônica: este arquivo substitui `.opencode/PROJECT_MEMORY.md`**

## Visão técnica atual

- Projeto FlowForge → **Forja Fluxo** (renomeação oficial 14/12/2026)
- Série de **26 prompts** — **15 de 26 implementados** (57,69%)
- **Prompt 15 concluído e HOMOLOGADO com ressalvas** (2026-12-14)
  - Backend: 179 testes
  - Frontend: 150 testes
  - E2E: 12/12 Playwright
  - Revisão independente: APROVADO COM RESSALVAS
  - npm audit: 0 vulns (upgrade next 16.5.1)
- **Prompt 15.2 concluído (preparação de publicação, parte 1)**
- **Prompt 15.3 EM REVISÃO** (preparação de publicação, parte 2 — gates
  15.3.5–15.3.8 concluídos; correção dos 4 bloqueadores do Gate 8 em
  andamento)
- **Prompt 16 BLOQUEADO** aguardando aprovação de publicação

## Progresso

**15 de 26 prompts (57,69%)** concluídos ou homologados.

| Status | Prompts |
|--------|---------|
| Concluído/Homologado | 1–15 |
| Pendente/Bloqueado | 16 |
| Planejado | 17–26 |

## Renomeação oficial

- **Marca pública**: Forja Fluxo (decisão do proprietário, 14/12/2026)
- **Identificadores técnicos preservados**:
  - Pacotes: `com.flowforge.*`
  - Constantes: `FLOWFORGE_*`
  - JWT claims: `flowforge.token`, `ISSUER`, `service=flowforge`
  - Arquivos: migrations, container_names, variáveis de ambiente

## Stack e arquitetura

- **Frontend** (`frontend/`): Next.js 16.5.1 (App Router) + TypeScript + React 19 + Tailwind v4
- **Backend** (`backend/`): Java 21 + Spring Boot 3.x + Flyway + PostgreSQL
- **Infra** (`docker-compose.yml`): PostgreSQL 17 em `localhost:5433`, RabbitMQ (management em 15672)

## Portas

| Serviço | Porta | Observação |
|---------|-------|------------|
| PostgreSQL Windows (nativo) | 5432 | **NUNCA usar/conflitar** |
| PostgreSQL Docker (backend) | 5433 | Ambiente de desenvolvimento |
| Backend API | 8080 | Spring Boot |
| Frontend | 3000 | Next.js dev |
| RabbitMQ mgmt | 15672 | Apenas infraestrutura |

## Autenticação

- **JWT HS256**, validade 24h (`app.jwt.expiry-seconds=86400`), sem refresh token
- Token armazenado em **`sessionStorage`** (`flowforge.token`)
- **Rejeitados para MVP**: `localStorage`, cookie `httpOnly` via BFF
- **Sem logout server-side** — backend stateless

## API client

- Cliente HTTP centralizado em `frontend/lib/api/client.ts`
- `NEXT_PUBLIC_API_URL` obrigatória — sem default
- Handler global único de 401
- Erros de rede: status `0` — **não destroem sessão**

## Contratos importantes

### Paginação e ordenação

- `GET /api/workflows`: paginação com `page` (default 0) e `size` (default 20, clamp [1, 100])
- **Ordenação FIXA**: `updatedAt DESC, id ASC` — sort do cliente é ignorado
- **404 uniforme** para recurso inexistente OU de outro usuário (anti-enumeration/anti-IDOR)

### Workflow payload

- Criação/edição: **apenas** `{ name, description? }`
- `status` e `userId` são derivados do servidor e proibidos por construção

### Registro

- `POST /api/auth/register`: retorna 201, **não autentica** (login é passo separado)

### Respostas 409 e 204 (detalhamento restaurado da memória anterior)

- **204** em `DELETE /api/workflows/{id}` bem-sucedido (sem corpo)
- **409** em:
  - `DELETE` de workflow **com execuções** (FK RESTRICT em `executions`) —
    mensagem fixa `Workflow has executions and cannot be deleted`;
  - **e-mail duplicado** no `POST /api/auth/register`;
  - **conflito de numeração de versão** (`UNIQUE (workflow_id, version_number)`
    + lock pessimista no workflow na criação);
  - **publicação de versão já `ACTIVE`** — `Workflow version already published`;
  - `POST …/graph` em versão **não mais `DRAFT`** — `Workflow version is not editable`
- **500** controlado: `Internal server error` sem stacktrace/SQL/IDs no corpo
  (detalhe só no log do servidor)

### Agregados

- **`totalElements` é o único agregado disponível** — o dashboard usa
  exclusivamente o `totalElements` do payload paginado como total global.
- **Não existem endpoints de métricas agregadas** no backend — nunca derivar
  contagens por status a partir de páginas parciais nem inventar números no front.

### Token em sessionStorage (rationale)

- Escopo **por aba** e expira ao fechar o navegador.
- **Imune a CSRF por construção** (não é cookie, não é enviado em requisições
  cross-site).
- **Risco de XSS assumido** nesta fase, com a mitigação **"nunca expor o
  token"**: só no header `Authorization`, nunca em URL, log, mensagem de erro,
  contexto React ou DOM.
- **Rejeitados para o MVP**: `localStorage` e cookie `httpOnly` via BFF;
  sem refresh token.

## Divergência URL (Prompt 15)

Documentado: frontend aceita valor vazio (`NEXT_PUBLIC_API_URL=""` como DRAFT permitido), enquanto backend rejeita como `INVALID_URL`. **O backend NÃO foi corrigido** — decisão explícita do usuário.

## Identidade visual

- Dark theme: `#08080c`
- Accent: `#00d4aa` (contraste AAA 10.47:1)

## Decisões ativas

### Prompt 15 — Modelo D Híbrido Profissional

- Adotado conforme especificado
- Componentes: `WorkflowValidationSection`, `NodeValidationBadge`
- Arquivos preservados: `flow-rules.ts`, `node-properties-panel.tsx`
- **NÃO executado**: Prompt 16 (engine de execução)

## Gates de publicação (15.3.5–15.3.8) — CONCLUÍDOS

- [x] **15.3.5** — Repositório público: `forjafluxo` (dono: diegovieiradv),
      branch padrão `master`
- [x] **15.3.6** — LICENSE MIT (arquivo novo, copyright 2026 Diego Vieira de
      Souza)
- [x] **15.3.7** — CI/CD configurado (`.github/workflows/ci-backend.yml`,
      `ci-frontend.yml`, `e2e.yml` — E2E via `workflow_dispatch` manual)
- [x] **15.3.8** — Screenshots E2E em `frontend/e2e/artifacts/` (15 PNGs,
      marca "Forja Fluxo")
- [x] README.md atualizado (identidade, visão geral, funcionalidades,
      tecnologias, arquitetura, instalação, qualidade, roadmap, autor, licença)
- [x] `docs/README.md` atualizado (índice) + `docs/api.md` criado (contratos
      REST) + `docs/frontend.md` sincronizado com o código

> **Estado verificado em 24/12/2026**: `git remote` `origin`
> (`https://github.com/diegovieiradv/forjafluxo`) configurado; `master`
> sincronizada com `origin/master` no commit `a914966`; repositório **PUBLIC**;
> CI Backend ✅ e CI Frontend ✅ sobre `a914966`. As notas anteriores sobre
> working tree não commitado e ausência de remote registram o estado histórico
> anterior a essa verificação.

## Estado atual da série

| Prompt | Status | Detalhes |
|--------|--------|----------|
| 9 | ✅ Concluído | App Shell |
| 10 | ✅ Concluído | Auth + CRUD workflows |
| 11 | ✅ Concluído/Homologado | Editor base (xyflow) |
| 12 | ✅ Concluído | Nodes + conexões |
| 13 | ✅ Concluído | Painel de configuração |
| 14 | ✅ Concluído | Persistência do grafo |
| 15 | ✅ Concluído/Homologado | Validação workflow (com ressalvas) |
| 16 | ⏸️ Bloqueado | Engine de execução — aguarda aprovação |

## Detalhes dos Prompts 11–14 (migrados da memória anterior)

> Conteúdo restaurado da memória anterior que se perdeu na migração para o
> stub. Completude, não substituto: `docs/frontend.md` segue sendo a
> referência detalhada.

### Prompt 11 — Base do editor visual (commit `79a932a`)

- Dependência `@xyflow/react` `^12.12.0`; rota `/workflows/[id]/editor`.
- Componentes em `frontend/components/editor/`: canvas, header, workspace,
  node library (placeholder) e CSS. `ReactFlowProvider` escopado só no editor.
- `nodes = []`/`edges = []` intencionalmente vazios nesta etapa; `Controls` e
  `Background` presentes.
- Reorganização do route group `(pages)`: container `max-w-6xl` migrou para
  `app/(app)/(pages)/layout.tsx` para o editor ter largura total.
- Validações: lint/tsc/build OK, 37 testes frontend, regressão backend 102/102.
- Re-review APROVADO COM CORREÇÕES (4 MINOR) — foco na Node Library, z-index,
  export named e title.

### Prompt 12 — Nodes e conexões (commit `17228f1`)

- 4 tipos (`node.type` estável): `manualTrigger`, `webhookTrigger`,
  `httpRequest`, `condition` — blocos visuais, sem execução real.
- Handles: gatilhos só `out`; HTTP/Condição `in` + `out`.
- Arquivos: `flow-node-types.ts`, `flow-rules.ts` (puras), `flow-rules.test.ts`
  (27 testes), `node-components.tsx`.
- Regras locais: sem self-loop, sem duplicidade (comparada por campos), sem
  conexão entrando em gatilho, `Object.hasOwn` para tipo desconhecido,
  remoção remove edges incidentes nos dois sentidos.
- Estado **só em memória**: sem storage, sem autosave, sem graph API.
- Validações: lint/tsc/build OK, **64 testes** frontend; Reviewer APROVADO
  (0 BLOCKER / 0 MAJOR / 0 MINOR). **Backend não alterado; nenhuma migration.**

### Prompt 13 — Painel de configuração (commit `15fc193`)

- `FlowNodeData` é **union discriminada por `type`**; constantes
  `HTTP_METHODS`, `CONDITION_OPERATORS`, `DEFAULT_TIMEOUT_MS=30000`,
  `MAX_TIMEOUT_MS=300000`, `MAX_HEADER_COUNT=50`.
- Funções puras em `flow-rules.ts`: `getDefaultConfig`, `updateNodeConfig`
  (imutável), 4 validadores + dispatcher `validateNodeConfig`.
- Painel `node-properties-panel.tsx`: seleção derivada de
  `nodes.find(n => n.selected)`; coluna `≥ lg` / drawer `< lg` exclusivo com a
  biblioteca; validação local **no blur** com `role="alert"`/`aria-invalid`/
  `aria-describedby` — **nunca desabilita edição**.
- Condição inclui descrição opcional; operadores exibidos em **PT-BR**.
- Testes: **97** (64 + 33 novos); Reviewer 0 BLOCKER/0 MAJOR/0 MINOR;
  validação visual confirmada no navegador. **Backend intocado.**

### Prompt 14 — Persistência do grafo (commit `4bcf888`)

- Graph API `GET/POST /api/workflows/{workflowId}/versions/{versionId}/graph`
  na versão `DRAFT`; carregamento encadeado workflow → versão DRAFT → grafo;
  save explícito pelo botão **Salvar** (sem autosave).
- `graph-persistence.ts`: `serializeGraph`, `deserializeGraph` (com
  `discards` defensivos) e `graphSnapshot` (base do dirty state — flags de UI
  ficam de fora).
- IDs de aresta via `crypto.randomUUID()` (coluna `connections.id` é UUID).
- Proteção de ownership em cadeia; 400 (dados inválidos), 404 uniforme e 409
  (versão não-`DRAFT`) no save.
- Validações da época: backend **131/131**, frontend 113/113; hoje regressão
  backend **179** e frontend **150**.
- Limitação registrada: criação de conexão no E2E via callback, sem
  confirmação visual do arraste manual.

## Testes

- Backend: **179 testes** (unitários + integração)
- Frontend: **150 testes** (Vitest)
- E2E: **12 testes** (Playwright)

## Adoção do Prompt Mestre 2.3

Este projeto adota o **Prompt Mestre 2.3** como metodologia de desenvolvimento. A metodologia é externa/proprietária — referenciar, não inventar conteúdo.

## Dívidas técnicas conscientes

1. `isAbortError` duplicado em 5 lugares — extrair para `lib/utils/abort.ts`
2. `AuthField` reutilizado fora do domínio auth — genéricar para `FormField`
3. Aviso pós-cadastro via `window.location.search`
4. Token no browser: risco XSS assumido (mitigação: nunca expor token)
5. Divergência URL frontend/backend (decisão de 2026-12-14, via Prompt 15)

## Restrições e convenções

- **Porta 5432 é inviolável** — PostgreSQL nativo do Windows, não pode ser usada
- Não persistir valores de `FLOWFORGE_JWT_SECRET`, credenciais, connection strings
- Backend não expõe métricas agregadas — use `totalElements`
- Não inventar fatos: usar apenas dados documentados

## Transferência de executor (D-015, 2026-12-28)

- Executor: **OpenCode → Dot** (determinação do proprietário).
- Ponto exato de retomada: `docs/checkpoints/002-checkpoint-publicacao-oficial.md`.
- Pendência principal na retomada: reexecutar o workflow E2E após a correção
  `a914966` (run atual de 22/12/2026 é anterior ao fix).

**Resumo:** fonte canônica da memória do projeto — 15/26 = 57,69% (Prompt 16
bloqueado; Prompt 15.3 em revisão; repositório PUBLIC com CI Backend/Frontend
aprovados, E2E pendente de reexecução). Executor: Dot (D-015). Leia/escreva
memória exclusivamente neste arquivo (e nos demais documentos de `docs/memory/`).