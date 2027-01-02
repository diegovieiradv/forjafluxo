# API REST — Forja Fluxo

Contratos REST do backend Spring Boot (`http://localhost:8080`). Este
documento consolida os contratos que antes viviam no `README.md` raiz —
eles **não foram alterados pela renomeação de marca**: os identificadores
técnicos (`com.flowforge`, `FLOWFORGE_*`, `flowforge.token`, ISSUER,
`service=flowforge`) permanecem os mesmos.

> **Rota base:** `http://localhost:8080`
> **Formato de erro único:** envelope `ApiError { status, error, message }`
> (`error` = reason phrase HTTP).
> **Auth:** `Authorization: Bearer <JWT>` (HS256, exp 24h).

---

## Autenticação (Prompt 5)

**Estratégia: Bearer JWT stateless (HS256, exp 24h) + BCrypt.** O JWT foi
escolhido porque frontend e backend são apps separadas com APIs que poderão
ser consumidas por outros clientes: o token viaja no header `Authorization`
(não em cookie/sessão), o servidor permanece **stateless** e, por não haver
cookie de sessão, o **CSRF fica desabilitado** por construção (a proteção
relevante é o header de CORS restrito, nunca `*`).

### Endpoints

| Método | Rota | Auth | Sucesso | Erros |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | público | `201` `{id, email, displayName, createdAt}` | `400` (validação), `409` (e-mail já existe) |
| `POST` | `/api/auth/login` | público | `200` `{token, tokenType: "Bearer", expiresIn: 86400}` | `401` genérico `"Invalid email or password"` (sem enumeração de usuários) |
| `GET` | `/api/auth/me` | `Authorization: Bearer <token>` | `200` UserResponse | `401` sem token / token inválido |

- **Rotas públicas:** `/api/health`, `POST /api/auth/register`,
  `POST /api/auth/login`. **Demais rotas** exigem token Bearer.
- **Sem logout server-side:** como o JWT é stateless e não há blacklist,
  não existe endpoint de logout — o cliente **descarta o token** localmente
  até ele expirar (24h).
- `POST /api/auth/register` retorna `201` e **não autentica** (sem token);
  o login é um passo separado.

### Política de senha

- **Cadastro (D-024): 8–128 caracteres**, exigindo **minúscula + maiúscula + dígito**, subordinados ao limite efetivo de **72 bytes UTF-8** do BCrypt. Senha acima desse limite retorna HTTP 400 com o envelope de validação existente, sem truncamento ou transformação; a senha nunca é exposta. O contrato de login permanece inalterado.
- Armazenamento com **BCrypt**; o hash (`password_hash`) **nunca** aparece
  em resposta ou log.
- Email normalizado em **lowercase**; busca por email **case-insensitive**.
- Login/registro com credenciais inválidas respondem **`401` genérico** — a
  resposta nunca revela se o e-mail existe (**sem enumeração de usuários**).

---

## Autorização — ownership (Prompt 6)

Camada de autorização por **dono do recurso**, sem RBAC/roles nesta etapa.

### Política 401 / 403 / 404 (com ownership)

| Status | Quando |
|---|---|
| `401` | Sem token, token inválido/expirado (entry point do SecurityConfig) ou principal JWT ausente/inválido na leitura (`InvalidTokenException` via `CurrentUser`) |
| `403` | Autenticado **sem permissão** quando a proibição **não** depende da existência do recurso (`AccessDeniedHandler`, JSON) |
| `404` | Recurso privado por ID **inexistente OU pertencente a outro usuário** → mesmo `404` com mensagem genérica `"Resource not found"` (`ResourceNotFoundException`, anti-enumeração — nunca revelar existência de ID alheio) |

### Mecanismos

- **`CurrentUser`** (`com.flowforge.auth.security`): único componente que lê
  o usuário autenticado — `SecurityContextHolder` → principal `Jwt` → `UUID`
  da claim `sub`. **Não** revalida a assinatura do token (o resource server
  já validou antes do controller). `GET /api/auth/me` usa este componente.
- **Queries ownership-aware** em `WorkflowRepository` e
  `CredentialRepository`: `findByIdAndUser_Id(id, userId)` e
  `existsByIdAndUser_Id(id, userId)` — um UUID de id conhecido **não** é
  autorização (anti-IDOR). Vazio/false → `ResourceNotFoundException` (404).
- **Sem `@PreAuthorize`/method security** nesta etapa: o ownership vive na
  query (mais testável). Sem RBAC, sem roles e sem migration nova.
- **Descendentes** (`workflow_versions`, `nodes`, `connections`,
  `executions`, ...): **não** carregam `user_id`; herdam autorização via join
  ao workflow raiz — não duplicar coluna de usuário.

---

## API de workflows — CRUD (Prompt 7)

Todas as rotas exigem `Authorization: Bearer <JWT>`; as únicas rotas
públicas são `/api/health`, `POST /api/auth/register` e
`POST /api/auth/login`.

### Endpoints

| Método | Rota | Sucesso | Erros |
|---|---|---|---|
| `POST` | `/api/workflows` | `201` WorkflowResponse (status inicial `DRAFT`) | `400`, `401`, `500` |
| `GET` | `/api/workflows?page=&size=` | `200` Page — só os workflows do usuário autenticado | `401`, `500` |
| `GET` | `/api/workflows/{id}` | `200` WorkflowResponse | `401`, `404`, `500` |
| `PUT` | `/api/workflows/{id}` | `200` WorkflowResponse | `400`, `401`, `404`, `500` |
| `DELETE` | `/api/workflows/{id}` | `204` (sem corpo) | `401`, `404`, `409`, `500` |

`{id}` é um **UUID**.

### Contrato

**Request** — mesmo payload para `POST` e `PUT` (`WorkflowRequest`):

```json
{ "name": "Meu workflow", "description": "descrição opcional" }
```

- `name` — **obrigatório**: não-blank, 1–200 caracteres (trim aplicado pelo
  servidor).
- `description` — **opcional**: texto livre; valor em branco é normalizado
  para `null`.

**Response** (`WorkflowResponse`):

```json
{
  "id": "3f8a1c2e-0f2b-4c7d-9a11-5e6d7c8b9a01",
  "name": "Meu workflow",
  "description": "descrição opcional",
  "status": "DRAFT",
  "createdAt": "2026-12-14T12:00:00Z",
  "updatedAt": "2026-12-14T12:00:00Z"
}
```

- `status` nasce `DRAFT` e é **definido pela aplicação** — o cliente não
  envia status.
- `PUT` **substitui** `name`/`description` (não faz merge parcial) e **não
  altera** `status`, dono (`userId`) nem `createdAt`; `updatedAt` é
  regenerado.
- O `userId`/dono **nunca** aparece na resposta.

### Paginação (`GET /api/workflows`)

Resposta no formato `Page` do Spring Data:

| Campo | Conteúdo |
|---|---|
| `content` | lista de WorkflowResponse da página atual |
| `totalElements` | total de workflows do usuário |
| `totalPages` | total de páginas |
| `number` | página atual (base 0) |
| `size` | tamanho efetivo da página |

- `page`: default `0` (valor negativo é corrigido para `0`).
- `size`: default `20`, **clamp [1, 100]** (máximo `100`, mínimo `1`).
- Ordenação **fixa** `updatedAt DESC, id ASC` (desempate determinístico). O
  `sort` enviado pelo cliente é **ignorado** — mantém a paginação estável e
  evita erro por propriedade de ordenação inexistente.

### Política de erros

| Status | Quando | `message` |
|---|---|---|
| `400` | payload inválido (validação de `name`) ou body malformado | `name: must not be blank` / `name: must be between 1 and 200 characters` (erros de campo juntos por `; `) ou `Malformed request body` |
| `401` | sem token, token inválido/expirado ou usuário do token não existe mais | `Unauthorized` |
| `404` | recurso **inexistente OU pertencente a outro usuário** — mesmo corpo | `Resource not found` |
| `409` | `DELETE` de workflow com histórico de execuções (FK RESTRICT em `executions`) | `Workflow has executions and cannot be deleted` |
| `500` | erro interno controlado | `Internal server error` — **sem** stacktrace, SQL ou IDs no corpo (detalhe só no log do servidor) |

**Anti-enumeração:** id inexistente e id de outro usuário produzem
**exatamente o mesmo `404`**. O `409` também usa mensagem fixa, sem detalhes
do banco. **`DELETE` bem-sucedido responde `204` sem corpo.**

### Ownership e mass assignment

- O dono vem **sempre** do token autenticado (`CurrentUser`), nunca do
  request.
- O DTO de entrada só expõe `{ name, description? }`: enviar `id`, `status`
  ou `userId` no body é **ignorado** — **mass assignment impossível por
  construção**.
- Toda leitura/mutação passa pela query ownership-aware
  `findByIdAndUser_Id`; a listagem usa `findAllByUser_Id` (nunca
  `findAll()`).

---

## API de workflow versions — versionamento (Prompt 8)

Criação, listagem paginada, leitura por id e publicação em
`/api/workflows/{workflowId}/versions`. Todas as rotas exigem Bearer JWT; o
dono é resolvido sempre pelo usuário autenticado (`CurrentUser`), em cadeia
até o workflow raiz.

### Endpoints

| Método | Rota | Sucesso | Erros |
|---|---|---|---|
| `POST` | `/api/workflows/{workflowId}/versions` | `201` `{id, versionNumber, status, createdAt, updatedAt}` — cria `DRAFT` com `versionNumber = MAX+1` (`1` na primeira) | `401`, `404` |
| `GET` | `/api/workflows/{workflowId}/versions?page=&size=` | `200` Page da mesma DTO — ordenado `versionNumber DESC` | `401`, `404` |
| `GET` | `/api/workflows/{workflowId}/versions/{versionId}` | `200` (mesma DTO) | `401`, `404` |
| `POST` | `/api/workflows/{workflowId}/versions/{versionId}/publish` | `200` com `status: "ACTIVE"` | `401`, `404`, `409` |

- `409` no `publish` quando a versão **já está `ACTIVE`**, com mensagem fixa
  `"Workflow version already published"`.
- Conflito de numeração (corrida na criação) também responde `409`.
- Os endpoints de escrita **não declaram `@RequestBody`**: o corpo do
  cliente é **ignorado por construção** (número e status vêm sempre do
  servidor).
- Listagem: mesmo clamp de paginação do CRUD (`size` default 20, máximo
  `100`, mínimo `1`; `page` nunca negativo; `sort` do cliente ignorado).

### Ciclo de vida `DRAFT → ACTIVE`

- Enum existente `WorkflowVersionStatus {DRAFT, ACTIVE, ARCHIVED}` —
  `ACTIVE` é o estado “publicado”; `ARCHIVED` fica reservado para prompts
  futuros.
- **Única transição exposta é `publish`**: não existe PUT/PATCH/DELETE de
  versão — o **histórico é preservado**.
- **Múltiplos `DRAFT` por workflow são permitidos** e **não há restrição de
  “único `ACTIVE`”** nesta etapa.
- **Concorrência:** lock pessimista (`SELECT ... FOR UPDATE`) no workflow
  durante a criação + constraint `UNIQUE (workflow_id, version_number)` como
  defesa final; violação responde `409`.
- **Publicar versão não altera `Workflow.status`:** `status` transiciona
  apenas na **versão**.
- Ownership em cadeia sempre via `CurrentUser` (inexistente e alheio
  produzem o mesmo `404`).

---

## Graph API — persistência do grafo (Prompt 14)

Endpoints de **grafo** (nós e conexões) consumidos pelo editor visual.
Ownership resolvido em cadeia (`workflow` filtrado por `user_id` →
`workflow_version` filtrada por `workflow_id`); inexistente, alheio ou
`workflowId` divergente produzem o **mesmo `404`**.

### Endpoints

| Método | Rota | Sucesso | Erros |
|---|---|---|---|
| `GET` | `/api/workflows/{workflowId}/versions/{versionId}/graph` | `200` `WorkflowVersionGraphDataDTO` (listas vazias numa versão nova) | `401`, `404` |
| `POST` | `/api/workflows/{workflowId}/versions/{versionId}/graph` | `200` com o grafo **recém-gravado** (relido do banco após o flush) | `400`, `401`, `404`, `409` |

### Contrato (`WorkflowVersionGraphDataDTO`)

```json
{
  "workflowVersionId": "…UUID…",
  "nodes": [
    { "id": "…UUID…", "nodeKey": "…", "nodeType": "httpRequest",
      "positionX": 120, "positionY": 80, "config": { "type": "httpRequest", "…": "…" } }
  ],
  "connections": [
    { "id": "…UUID…", "workflowVersionId": "…UUID…",
      "sourceNodeId": "…UUID…", "targetNodeId": "…UUID…",
      "sourceHandle": "out", "targetHandle": "in", "metadata": null }
  ]
}
```

- `nodes[]`: `id`, `nodeKey`, `nodeType`, `positionX`, `positionY`, `config`
  (JSONB).
- `connections[]`: `id`, `workflowVersionId`, `sourceNodeId`, `targetNodeId`,
  `sourceHandle`, `targetHandle`, `metadata` (JSONB, pode ser `null`).
- `POST` **substitui o grafo inteiro** da versão (delete + reinsert
  transacional, com `flush` entre operações para respeitar a ordem das FKs).
- Ids vindos do cliente são **preservados** (`Node.assignId` /
  `Connection.assignId`); ids nulos ganham UUID do servidor.
- `nodeKey`/`nodeType` têm limite de 100 chars (VARCHAR da V1).

### Política de erros do save

Envelope único `ApiError {status, error, message}`:

| Status | Quando | `message` |
|---|---|---|
| `400` | `InvalidGraphDataException` — `workflowVersionId` do body ≠ URL; listas/nós/conexões nulos; `nodeKey`/`nodeType` em branco ou > 100 chars; chaves/ids duplicados; referência a nó inexistente; self-loop | mensagem fixa por tipo de falha (sem SQL/stacktrace) |
| `404` | workflow/versão inexistente, alheio ou de outro workflow | `Resource not found` |
| `409` | `WorkflowVersionNotEditableException` — versão não é mais `DRAFT` | `Workflow version is not editable` |

### Decisões de design

- **Grafo editável só em `DRAFT`**: leitura (`GET`) funciona em qualquer
  status; gravação (`POST`) em versão `ACTIVE`/`ARCHIVED` → `409` (conflito
  de **estado**).
- **Substituição total, não merge**: o contrato é o grafo completo da
  versão — o editor envia tudo o que está em tela.
- **Validação antes do persist** (`validateGraphData`): dados inválidos
  viram `400` em vez de `500`.
- **Ownership sem `user_id` em `nodes`/`connections`**: as queries partem do
  `workflow_version_id` validado contra o workflow do usuário.

---

## Resumo das respostas `409` e `204`

| Status | Caso |
|---|---|
| `204` | `DELETE /api/workflows/{id}` bem-sucedido (sem corpo) |
| `409` | `DELETE` de workflow **com execuções** (FK RESTRICT) |
| `409` | e-mail duplicado no `POST /api/auth/register` |
| `409` | conflito de numeração de versão (`UNIQUE (workflow_id, version_number)`) |
| `409` | `publish` de versão **já `ACTIVE`** (`"Workflow version already published"`) |
| `409` | `POST …/graph` em versão que **não é mais `DRAFT`** (`"Workflow version is not editable"`) |

---

## Variáveis de ambiente do backend

| Variável | Default (dev local) | Observação |
|---|---|---|
| `FLOWFORGE_DB_URL` | `jdbc:postgresql://localhost:5433/flowforge` | URL JDBC do datasource |
| `FLOWFORGE_DB_USER` | `flowforge` | Usuário do PostgreSQL |
| `FLOWFORGE_DB_PASSWORD` | `flowforge_dev` | Senha do PostgreSQL (**nunca persistir valor real**) |
| `FLOWFORGE_JWT_SECRET` | placeholder de desenvolvimento | segredo HS256 (`app.jwt.secret`) — usar valor forte em produção |
| `FLOWFORGE_CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | CORS restrito às origens do frontend — **nunca** `*` |

Também relevantes: `app.jwt.expiry-seconds=86400` (24h, retornado como
`expiresIn` no login).

- **Porta 5432 é o PostgreSQL nativo do Windows — não usar**; o Docker
  Compose usa **5433**.
- Flyway é a fonte de verdade do schema (`V1__create_initial_schema.sql`,
  `V2__add_password_hash_to_users.sql`); Hibernate roda com
  `ddl-auto=validate`.

---

## Testes de contrato

- Backend: `cd backend && mvn test` — **179 testes** (inclui integração de
  auth, ownership, CRUD, versões, grafo e validação de workflow).
- Frontend: `cd frontend && npm test` — **150 testes** (Vitest).
- E2E: `cd frontend && npx playwright test` — **12 specs Playwright**
  (requer backend na porta 8080 + frontend buildado; ver
  `frontend/playwright.config.ts`).

Relacionados: [`README.md`](../README.md) (visão geral),
[`frontend.md`](frontend.md) (arquitetura frontend),
[`README.md`](README.md) (índice da documentação).
