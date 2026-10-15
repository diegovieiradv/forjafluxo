# FlowForge

**FlowForge** é uma plataforma de automação visual de workflows — concebida para permitir que usuários desenhem, configurem e executem fluxos de trabalho de forma visual (arrastar-e-soltar), conectando passos de automação em um canvas.

> **Estágio atual: Fundação (Prompt 1) + infraestrutura local (Prompt 2) + banco de dados e migrations (Prompt 3) + modelo de domínio Java/JPA (Prompt 4) + autenticação Bearer JWT + BCrypt (Prompt 5) + autorização/ownership (Prompt 6) + CRUD de workflows (Prompt 7) + versionamento de workflows (Prompt 8) + **frontend base / App Shell (Prompt 9)** + **frontend conectado à API: autenticação, CRUD de workflows e dashboard (Prompt 10)** + **base do editor visual (Prompt 11)** + **nodes e conexões do editor em memória (Prompt 12)** + **painel de configuração dos nodes (Prompt 13)** + **persistência do grafo do editor na versão DRAFT (Prompt 14).** O repositório contém a espinha dorsal do frontend e do backend (endpoint de health check, autenticação: register/login/me, a API REST de workflows `/api/workflows`, a API de versões `/api/workflows/{workflowId}/versions` e a graph API `/api/workflows/{workflowId}/versions/{versionId}/graph`), a infraestrutura local de desenvolvimento (PostgreSQL + RabbitMQ via Docker Compose), a camada de persistência: o backend **conecta ao PostgreSQL** (Spring Data JPA + Flyway), o schema inicial (8 tabelas) já foi criado e o **modelo de domínio JPA** (8 entidades + 8 repositories) está mapeado e validado via `ddl-auto=validate`. A autenticação (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) está implementada com **Bearer JWT stateless (HS256, exp 24h) + BCrypt**. A autorização de ownership (Prompt 6) introduz `CurrentUser` (leitura centralizada do usuário autenticado), queries ownership-aware (`findByIdAndUser_Id`/`existsByIdAndUser_Id`) e a política **401/403/404 anti-enumeração** — ver seção “Autorização”. O **CRUD de workflows** (Prompt 7) expõe `POST/GET/PUT/DELETE /api/workflows` com paginação, payload validado e a mesma política de ownership — ver seção “API de workflows”. O **versionamento de workflows** (Prompt 8) expõe criação/listagem/leitura/publicação de versões em `/api/workflows/{workflowId}/versions` (`DRAFT → ACTIVE`) — ver seção “API de workflow versions”. A **graph API** (Prompt 14) expõe leitura e gravação do **grafo** (nós e conexões) em `/api/workflows/{workflowId}/versions/{versionId}/graph` — o grafo só é editável em `DRAFT` (save em versão publicada → `409`) — ver seção “Graph API”. O **frontend base** (Prompt 9) implementa o **App Shell responsivo** (Sidebar drawer mobile, ícones tablet, labels desktop), **identidade visual com tokens centralizados** (tema escuro fixo, contraste WCAG AA verificado), **Topbar** com menu do usuário, **componentes UI fundamentais** (Button, Card, Badge, EmptyState, PageHeader, Dialog), **Server Components por padrão** com Client Components mínimos, **autenticação conectada** (`/login`, `/register`, sessão via `GET /api/auth/me`, token em `sessionStorage`, grupo `(app)` protegido por `RouteGuard`), **CRUD de workflows conectado** (lista paginada, criação, detalhe, edição e exclusão com 404/409 tratados), **dashboard com dados reais** (total via `totalElements` + workflows recentes, sem métricas inventadas) e **9 rotas** (landing, login, registro, 5 áreas internas e detalhe de workflow). **113 testes frontend (Vitest)** + **131 testes backend aprovados** (0 failures, 0 errors, 0 skipped). Build de produção, lint e TypeScript exit 0. Validação visual do App Shell (Desktop/Tablet/Mobile) via Playwright: 12/12 passados. Ainda **não existem** RBAC (roles), histórico de execuções, execution engine, mensageria funcional nem gestão de credenciais (a rota `/credentials` é placeholder estrutural, sem consumo de API).

---

## Arquitetura planejada (ALTO NÍVEL — planejado, não implementado)

A visão de longo prazo é um **monólito modular** com frontend e backend separados, complementado por componentes assíncronos:

```
[ Frontend (Next.js) ]  --->  [ Backend (Spring Boot) ]  --->  [ RabbitMQ ]  --->  [ Worker / Engine ]
        |                              |
   editor visual                 API REST, domínio
   (planejado)                  (em construção)
```

**Importante:** RabbitMQ, Worker e Execution Engine estão **planejados** e **não implementados**. O editor visual em `/workflows/[id]/editor` já tem **nodes, conexões, painel de configuração e persistência do grafo** (Prompts 11–14 — 4 tipos de node, biblioteca por botão, regras locais de conexão, "Configuração do nó" com validação local por campo e save/load do grafo na versão `DRAFT` via graph API; **sem autosave, sem validação completa e sem execução**); **validação completa e engine** continuam **planejados**.

---

## Stack: planejado vs. hoje

| Camada | Planejado | Implementado HOJE |
|---|---|---|
| Frontend | Next.js + React + TypeScript + Tailwind, editor visual (XYFlow) | Next.js 16 + React 19 + TS + Tailwind 4, **App Shell responsivo (Sidebar + Topbar), 10 rotas, tokens de identidade visual, componentes UI base, autenticação (`/login`/`/register`), CRUD de workflows e dashboard conectados à API**, **editor visual com nodes, conexões, painel de configuração e persistência do grafo na versão DRAFT** (4 tipos de node, biblioteca por botão, "Configuração do nó" com validação local, save/load via graph API, `/workflows/[id]/editor`) — `docs/frontend.md` |
| Backend | Java 21 + Spring Boot, modular | Java 21 + Spring Boot; endpoints `GET /api/health`, `/api/auth/*`, CRUD `/api/workflows` (Prompt 7), versões `/api/workflows/{workflowId}/versions` (Prompt 8) e grafo `/api/workflows/{workflowId}/versions/{versionId}/graph` (Prompt 14) |
| Banco de dados | PostgreSQL (+ Flyway) | Spring Data JPA + driver PostgreSQL + Flyway; migrations `V1__create_initial_schema.sql` (8 tabelas) + `V2__add_password_hash_to_users.sql` (`password_hash`); **8 entidades JPA + 8 repositories** no domínio (Prompt 4) |
| Mensageria | RabbitMQ | **infra local existe** (RabbitMQ 4 via Docker); aplicação **não conectada**; producers/consumers não implementados |
| Worker / Engine | Execution Engine + Worker assíncrono | **não implementado** |
| Auth | JWT / security | **Bearer JWT stateless (HS256, exp 24h) + BCrypt**; endpoints `/api/auth/*` (register, login, me); **sem logout server-side** (stateless, cliente descarta o token) — ver seção “Autenticação” |
| Infra | Docker, CI/CD, deploy | Docker Compose local (PG + RabbitMQ) **implementado**; CI/CD, deploy e Kubernetes **não implementados** |

---

## Estrutura atual

```
project-flowforge/
├── frontend/          # Next.js (App Router, TypeScript, Tailwind)
├── backend/           # Spring Boot (Maven, Java 21)
│   ├── src/main/java/com/flowforge/domain/  # domínio JPA: model/, enums/, repository/
│   ├── src/main/java/com/flowforge/workflow/  # API de workflows: controller, service, dto/
│   └── src/main/resources/db/migration/  # migrations Flyway
├── docs/              # Documentação do projeto
├── docker-compose.yml # Infra local: PostgreSQL + RabbitMQ
├── .env.example       # Variáveis de ambiente (copiar para .env)
├── README.md
└── .gitignore
```

---

## Requisitos locais

Baseado nas versões reais deste ambiente:

- **Node.js** 22+ e **npm** 10+ (usados: Node 22.23.1, npm 10.9.8)
- **Java** 21 (usado: OpenJDK/Oracle 21.0.7)
- **Maven** 3.9+ (usado: 3.9.12)
- **Docker Desktop** com **Docker Compose v2** (para a infraestrutura local)

---

## Como executar

### Frontend

> **Pré-requisito:** copie `frontend/.env.example` para `frontend/.env.local` e defina
> `NEXT_PUBLIC_API_URL` (obrigatória, **sem default** — normalmente `http://localhost:8080`).
> Sem ela a aplicação falha com erro explícito ao iniciar: URL errada é bug de
> configuração, não algo a silenciar.

```powershell
cd frontend
npm install
npm run dev        # http://localhost:3000
```

Build e checagens:

```powershell
npm run build
npm run lint
npx tsc --noEmit
```

Testes unitários (Vitest — nenhum acesso real à rede):

```powershell
npm test
```

### Backend

> **Pré-requisito:** o PostgreSQL do Docker Compose deve estar ativo (`docker compose up -d`) antes de `mvn test` ou `mvn spring-boot:run` — ver seção de infraestrutura local.

```powershell
cd backend
mvn spring-boot:run    # http://localhost:8080
```

Testes e empacotamento:

```powershell
mvn test
mvn -q package -DskipTests
```

Smoke check:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
# => status: UP, service: flowforge
```

---

## Infraestrutura local (Docker)

Infraestrutura de desenvolvimento local definida em `docker-compose.yml` (PostgreSQL + RabbitMQ).

**Pré-requisito:** Docker Desktop rodando.

**Preparar o env** (copia `.env.example` para `.env`, que é gitignored):

```powershell
copy .env.example .env
```

**Iniciar / estado / logs:**

```powershell
docker compose up -d
docker compose ps
docker compose logs -f postgres
docker compose logs -f rabbitmq
```

**Management UI do RabbitMQ:** http://localhost:15672 (login `flowforge` / `flowforge_dev`)

**Parar:**

```powershell
docker compose down          # preserva os volumes (dados)
docker compose down -v       # APAGA os volumes — usar com cuidado
```

**Portas:**

| Serviço | Porta (host) | Observação |
|---|---|---|
| PostgreSQL | **5433** | 5432 é o PostgreSQL nativo do Windows — **não** é do FlowForge, não tocar |
| RabbitMQ AMQP | **5672** | |
| RabbitMQ Management | **15672** | UI em http://localhost:15672 |

**Volumes nomeados** (persistência local dos dados entre restarts):

- `project-flowforge_pgdata` — dados do PostgreSQL
- `project-flowforge_rabbitmq_data` — dados do RabbitMQ

**Propósito dos serviços:**

- **PostgreSQL** — banco de dados do backend (conectado nesta etapa via Flyway/JPA).
- **RabbitMQ** — futura mensageria (fila entre backend e worker/engine).

> **Aviso:** o backend **já conecta** ao PostgreSQL (ver seção “Banco de dados” abaixo). RabbitMQ continua apenas como infraestrutura — **não integrado** à aplicação. O frontend permanece sem conexão com estes serviços.

---

## Banco de dados (PostgreSQL + Flyway)

**Como o backend conecta** — datasource configurável por variáveis de ambiente:

| Variável | Default (dev local) |
|---|---|
| `FLOWFORGE_DB_URL` | `jdbc:postgresql://localhost:5433/flowforge` |
| `FLOWFORGE_DB_USER` | `flowforge` |
| `FLOWFORGE_DB_PASSWORD` | `flowforge_dev` |

- **Flyway é a fonte de verdade do schema.** O Hibernate roda com `ddl-auto=validate` — apenas valida, nunca cria nem altera tabelas.
- **Migrations:** `backend/src/main/resources/db/migration/` — `V1__create_initial_schema.sql` (8 tabelas, já aplicada) + `V2__add_password_hash_to_users.sql` (`users.password_hash VARCHAR(60) NOT NULL`, já aplicada).
- **Como verificar migrations aplicadas:** consultar `flyway_schema_history` (ex.: `SELECT version, description, success FROM flyway_schema_history;` via `psql`/`docker compose exec postgres ...`) ou rodar `mvn test`, que valida a aplicação (`MigrationAppliedTests`).
- **Pré-requisito:** PostgreSQL Docker ativo (`docker compose up -d`) antes de `mvn test` / `mvn spring-boot:run`.

**Estrutura criada (8 tabelas)** — schema SQL mapeado por entidades JPA (validado via `ddl-auto=validate`):

| Tabela | Propósito |
|---|---|
| `users` | Usuários do FlowForge (auth: `password_hash` adicionado na V2) |
| `workflows` | Fluxos pertencentes a usuários |
| `workflow_versions` | Snapshots/versões imutáveis de um workflow |
| `nodes` | Nós do grafo de uma versão de workflow |
| `connections` | Arestas entre nós (conexões do grafo) |
| `credentials` | Credenciais de integração por usuário |
| `executions` | Execuções de uma versão de workflow (histórico) |
| `node_executions` | Passo individual de cada execução (histórico por nó) |

Convenções: PKs UUID, timestamps `TIMESTAMPTZ`, JSONB em configs/execuções. `flyway_schema_history` registra **versions 1 e 2 / success**.

**Limites desta etapa:** existem **schema SQL** e **entidades JPA** mapeadas e validadas (8 entidades + 8 repositories). A **autenticação** (Prompt 5), a **autorização de ownership** (Prompt 6) e o **CRUD de workflows** (Prompt 7) estão implementados; **não existem** RBAC (roles), API de credenciais nem execução de workflows — são etapas futuras.

---

## Autenticação (Prompt 5)

**Estratégia: Bearer JWT stateless (HS256, exp 24h) + BCrypt.** O JWT foi escolhido porque frontend e backend são apps separadas com APIs que poderão ser consumidas por outros clientes no futuro: o token viaja no header `Authorization` (não em cookie/sessão), o servidor permanece **stateless** (sem sessão armazenada) e, por não haver cookie de sessão, o **CSRF fica desabilitado** por construção (a proteção relevante é o header de CORS restrito, nunca `*`).

### Endpoints

| Método | Rota | Auth | Sucesso | Erros |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | público | `201` `{id, email, displayName, createdAt}` | `400` (validação), `409` (email já existe) |
| `POST` | `/api/auth/login` | público | `200` `{token, tokenType: "Bearer", expiresIn: 86400}` | `401` genérico `"Invalid email or password"` (sem enumeração de usuários) |
| `GET` | `/api/auth/me` | `Authorization: Bearer <token>` | `200` UserResponse | `401` sem token / token inválido |

- **Rotas públicas:** `/api/health`, `POST /api/auth/register`, `POST /api/auth/login`. **Demais rotas** exigem token Bearer.
- **Sem logout server-side:** como o JWT é stateless e não há blacklist, não existe endpoint de logout — o cliente **descarta o token** localmente até ele expirar (24h).

### Política de senha

- **8–128 caracteres**, exigindo **minúscula + maiúscula + dígito**.
- Armazenamento com **BCrypt**; o hash (`password_hash`) **nunca** aparece em resposta ou log.
- Email normalizado em **lowercase**; busca por email **case-insensitive**.

### Configuração (env)

| Variável | Valor (dev) | Observação |
|---|---|---|
| `FLOWFORGE_JWT_SECRET` | placeholder de desenvolvimento | segredo HS256 (`app.jwt.secret`) — usar valor forte em produção |
| `app.jwt.expiry-seconds` | `86400` (24h) | expiração do token (retornada como `expiresIn` no login) |
| `FLOWFORGE_CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | CORS restrito às origens do frontend — **nunca** `*` |

### Migration V2

- `V2__add_password_hash_to_users.sql` — adiciona `users.password_hash VARCHAR(60) NOT NULL` à tabela `users` (que estava vazia). `V1__create_initial_schema.sql` permanece intacta.

### Limites desta etapa

- **Sem logout server-side** (stateless, sem blacklist — cliente descarta o token).
- **Sem refresh token**, **sem rate-limit**.
- Autenticação **sim**; **autorização de recursos (RBAC)** fica para o **Prompt 6**.
- Validação: **42 testes aprovados** (Tester 42/42; Reviewer aprovado sem blockers) — na época do Prompt 5; hoje são **54** (inclui os testes de autorização do Prompt 6).

---

## Autorização — ownership (Prompt 6)

Camada de autorização por **dono do recurso**, sem RBAC/roles nesta etapa.

### Política 401 / 403 / 404

| Status | Quando |
|---|---|
| `401` | Sem token, token inválido/expirado (entry point do SecurityConfig) ou principal JWT ausente/inválido na leitura (`InvalidTokenException` via `CurrentUser`) |
| `403` | Autenticado **sem permissão** quando a proibição **não** depende da existência do recurso (`AccessDeniedHandler`, JSON) |
| `404` | Recurso privado por ID **inexistente OU pertencente a outro usuário** → mesmo `404` com mensagem genérica `"Resource not found"` (`ResourceNotFoundException`, anti-enumeração — nunca revelar existência de ID alheio) |

### Mecanismos

- **`CurrentUser`** (`com.flowforge.auth.security`): único componente que lê o usuário autenticado — `SecurityContextHolder` → principal `Jwt` → `UUID` da claim `sub`. **Não** revalida a assinatura do token (o resource server já validou antes do controller). `GET /api/auth/me` usa este componente (parsing manual removido do controller).
- **Queries ownership-aware** em `WorkflowRepository` e `CredentialRepository`: `findByIdAndUser_Id(id, userId)` e `existsByIdAndUser_Id(id, userId)` — um UUID de id conhecido **não** é autorização (anti-IDOR). Os endpoints usam a query; vazio/false → `ResourceNotFoundException` (404).
- **Sem `@PreAuthorize`/method security** nesta etapa: o ownership vive na query (mais testável). Sem RBAC, sem roles, sem migration nova e sem API de credenciais. O CRUD de workflows (Prompt 7) **reusa esta mesma política** — ver seção “API de workflows”.
- **Descendentes** (`workflow_versions`, `nodes`, `connections`, `executions`, ...): **não** carregam `user_id`; no futuro herdam autorização via join ao workflow raiz (`findByIdAndUser_Id`) — não duplicar coluna de usuário.

Validação: **54 testes aprovados** (42 anteriores + 12 novos de autorização/ownership).

---

## API de workflows — CRUD (Prompt 7)

Primeira API de domínio do backend: CRUD de workflows em `/api/workflows`, com isolamento por usuário. **Todas as rotas exigem** `Authorization: Bearer <JWT>` (protegidas por `anyRequest().authenticated()`); as únicas rotas públicas continuam `/api/health`, `POST /api/auth/register` e `POST /api/auth/login`.

### Endpoints

| Método | Rota | Sucesso | Erros |
|---|---|---|---|
| `POST` | `/api/workflows` | `201` WorkflowResponse (status inicial `DRAFT`) | `400`, `401`, `500` |
| `GET` | `/api/workflows?page=&size=` | `200` Page — só os workflows do usuário autenticado | `401`, `500` |
| `GET` | `/api/workflows/{id}` | `200` WorkflowResponse | `401`, `404`, `500` |
| `PUT` | `/api/workflows/{id}` | `200` WorkflowResponse | `400`, `401`, `404`, `500` |
| `DELETE` | `/api/workflows/{id}` | `204` (sem corpo) | `401`, `404`, `409`, `500` |

`{id}` é um **UUID**. Não há endpoints de versão, publicação ou execução nesta etapa (ver “Limitações desta etapa”).

### Contrato

**Request** — mesmo payload para `POST` e `PUT` (`WorkflowRequest`):

```json
{ "name": "Meu workflow", "description": "descrição opcional" }
```

- `name` — **obrigatório**: não-blank, 1–200 caracteres (trim aplicado pelo servidor).
- `description` — **opcional**: texto livre, sem limite de tamanho; valor em branco é normalizado para `null`.

**Response** — criado, atualizado ou consultado (`WorkflowResponse`):

```json
{
  "id": "3f8a1c2e-0f2b-4c7d-9a11-5e6d7c8b9a01",
  "name": "Meu workflow",
  "description": "descrição opcional",
  "status": "DRAFT",
  "createdAt": "2026-09-25T12:00:00Z",
  "updatedAt": "2026-09-25T12:00:00Z"
}
```

- `status` nasce `DRAFT` e é **definido pela aplicação** — o cliente não envia status.
- `PUT` **substitui** `name`/`description` (não faz merge parcial) e **não altera** `status`, dono (`userId`) nem `createdAt`; `updatedAt` é regenerado na atualização.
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
- `size`: default `20`, **máximo `100`** (clamp defensivo; mínimo `1`).
- Ordenação **fixa** `updatedAt DESC, id ASC` (desempate determinístico). O `sort` enviado pelo cliente é **ignorado** — mantém a paginação estável e evita erro por propriedade de ordenação inexistente.

### Política de erros

Envelope único **`ApiError {status, error, message}`** (`error` = reason phrase HTTP):

| Status | Quando | `message` |
|---|---|---|
| `400` | payload inválido (validação de `name`) ou body malformado | `name: must not be blank` / `name: must be between 1 and 200 characters` (erros de campo juntos por `; `) ou `Malformed request body` |
| `401` | sem token, token inválido/expirado ou usuário do token não existe mais | `Unauthorized` |
| `404` | recurso **inexistente OU pertencente a outro usuário** — mesmo corpo | `Resource not found` |
| `409` | `DELETE` de workflow com histórico de execuções (FK RESTRICT em `executions`) | `Workflow has executions and cannot be deleted` |
| `500` | erro interno controlado | `Internal server error` — **sem** stacktrace, SQL ou IDs no corpo (detalhe só no log do servidor) |

**Anti-enumeração:** id inexistente e id de outro usuário produzem **exatamente o mesmo `404`** — a resposta nunca confirma a existência de um id alheio. O `409` também usa mensagem fixa, sem detalhes do banco.

### Ownership e mass assignment

- O dono vem **sempre** do token autenticado (`CurrentUser`), nunca do request.
- O DTO de entrada só expõe `name`/`description`: enviar `id`, `status` ou `userId` no body é **ignorado** (mass assignment impossível por construção).
- Toda leitura/mutação passa pela query ownership-aware `findByIdAndUser_Id`; a listagem usa `findAllByUser_Id` (nunca `findAll()`) — ver seção “Autorização”.

### Limitações desta etapa

- **Sem versionamento de workflow**: `workflow_versions` existe no schema/entidade, mas **não há API** de versões.
- **Sem draft/publish**: `status` nasce `DRAFT` e não há transição de status nesta etapa.
- **Sem modelação de nós/edges nesta API**: o CRUD gerencia só `name`/`description`/`status`; o conteúdo do grafo (nós/edges) ficou com a **graph API** do Prompt 14 — ver seção “Graph API”.
- **Sem execution engine** e **sem RabbitMQ/AMQP no backend** (o RabbitMQ é apenas infraestrutura Docker).
- **Sem webhook** e **sem RBAC** (roles).

---

## API de workflow versions — versionamento (Prompt 8)

API de versões de workflow em `/api/workflows/{workflowId}/versions`: criação, listagem paginada, leitura por id e publicação. **Todas as rotas exigem** `Authorization: Bearer <JWT>` — qualquer requisição sem token responde `401`. O dono é resolvido sempre pelo usuário autenticado (`CurrentUser`), em cadeia até o workflow raiz — ver seção “Autorização”.

### Endpoints

| Método | Rota | Sucesso | Erros |
|---|---|---|---|
| `POST` | `/api/workflows/{workflowId}/versions` | `201` `{id, versionNumber, status, createdAt, updatedAt}` — cria `DRAFT` com `versionNumber = MAX+1` (`1` na primeira) | `401`, `404` |
| `GET` | `/api/workflows/{workflowId}/versions?page=&size=` | `200` Page da mesma DTO — ordenado `versionNumber DESC` | `401`, `404` |
| `GET` | `/api/workflows/{workflowId}/versions/{versionId}` | `200` (mesma DTO) | `401`, `404` |
| `POST` | `/api/workflows/{workflowId}/versions/{versionId}/publish` | `200` com `status: "ACTIVE"` | `401`, `404`, `409` |

- `{workflowId}` e `{versionId}` são **UUIDs**. A cadeia workflow + versão é validada pelo usuário autenticado: **inexistente e alheio produzem o mesmo `404`** (`Resource not found`, anti-enumeração).
- Os endpoints de escrita **não declaram `@RequestBody`**: o corpo do cliente é **ignorado por construção** (mass assignment impossível — número e status vêm sempre do servidor).
- Listagem: clamp defensivo de paginação — `size` default `20`, **máximo `100`** (mínimo `1`), `page` nunca negativo; o `sort` enviado pelo cliente é **ignorado** (ordenação fixa `versionNumber DESC`), igual ao CRUD de workflows.
- `409` no publish quando a versão já está `ACTIVE`, com mensagem fixa `"Workflow version already published"`.

### Decisões de design

- **Ciclo de vida `DRAFT → ACTIVE`** no enum existente `WorkflowVersionStatus {DRAFT, ACTIVE, ARCHIVED}` — `ACTIVE` é o estado “publicado”; **nenhum enum novo** foi adicionado (`ARCHIVED` fica reservado para prompts futuros).
- **Única transição exposta é `publish`**: não existe endpoint de edição nem `DELETE` de versão (PUT/PATCH também ausentes) — o **histórico é preservado**.
- **Múltiplos `DRAFT` por workflow são permitidos** e **não há restrição de “único `ACTIVE`”** — vigência/arquivamento ficam para prompts futuros.
- **Concorrência de numeração:** lock pessimista (`SELECT ... FOR UPDATE`) no workflow durante a criação + constraint `UNIQUE (workflow_id, version_number)` como defesa final; violação responde `409`.
- **Publicação de versão não altera `Workflow.status`:** a entidade `Workflow` permanece como estava (`DRAFT`/etc.) — `status` transiciona apenas na **versão**.
- **Ownership em cadeia** sempre via `CurrentUser`; nós/conexões e execution engine **não** fazem parte desta etapa — execuções (futuras) referenciarão `workflow_version_id`.

Validação: **102 testes aprovados** (76 do baseline + 26 novos do Prompt 8 — 20 de integração + 6 IDOR; 0 failures, 0 errors, 0 skipped).

---

## Graph API — persistência do grafo (Prompt 14)

A API de versões ganhou os endpoints de **grafo** (nós e conexões) em
`/api/workflows/{workflowId}/versions/{versionId}/graph`, consumidos pelo
editor visual. **Todas as rotas exigem** `Authorization: Bearer <JWT>`; o dono
é resolvido em cadeia (`workflow` filtrado por `user_id` → `workflow_version`
filtrada por `workflow_id`) — inexistente, alheio ou `workflowId` divergente
produzem o **mesmo `404`** (anti-enumeração, igual aos demais recursos).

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

- `POST` **substitui o grafo inteiro** da versão (delete + reinsert
  transacional, com `flush` entre operações para respeitar a ordem das FKs —
  conexões antes de nós na remoção; nós antes de conexões na inserção).
- Ids vindos do cliente são **preservados** (`Node.assignId` /
  `Connection.assignId` — conexões referenciam nós por UUID puro; ids nulos
  ganham UUID do servidor).
- `config`/`metadata` são JSONB; `nodeKey`/`nodeType` têm limite de 100 chars
  (VARCHAR da V1).

### Política de erros do save

Envelope único `ApiError {status, error, message}` (mesmo padrão das demais
APIs):

| Status | Quando | `message` |
|---|---|---|
| `400` | `InvalidGraphDataException` — `workflowVersionId` do body ≠ URL; listas/nós/conexões nulos; `nodeKey`/`nodeType` em branco ou > 100 chars; chaves de nó duplicadas; ids de nó duplicados; ids de conexão duplicados; referência a nó inexistente; self-loop | mensagem fixa por tipo de falha (sem SQL/stacktrace) |
| `404` | workflow/versão inexistente, alheio ou de outro workflow | `Resource not found` |
| `409` | `WorkflowVersionNotEditableException` — versão não é mais `DRAFT` (grafo de versão publicada/arquivada é histórico congelado) | `Workflow version is not editable` |

Handlers no `AuthExceptionHandler` (400/409 novos ao lado dos 409 já
existentes).

### Decisões de design

- **Grafo editável só em `DRAFT`**: leitura (`GET`) funciona em qualquer
  status; gravação (`POST`) em versão `ACTIVE`/`ARCHIVED` → `409` (conflito de
  **estado**, análogo ao `publish` duas vezes).
- **Substituição total, não merge**: o contrato é o grafo completo da versão —
  o editor envia tudo o que está em tela; o backend não faz patch.
- **Validação antes do persist**: `validateGraphData` (visibilidade de pacote
  para teste unitário direto) converte dados inválidos em `400` em vez de
  deixar `DataIntegrityViolationException` virar `500`.
- **Ownership sem `user_id` em `nodes`/`connections`**: as queries partem do
  `workflow_version_id` validado contra o workflow do usuário (mesma cadeia do
  Prompt 8 — não duplicar coluna de usuário).
- **Leitura via `findByWorkflowVersion_Id`/`findByWorkflowVersionId`** nos
  repositórios `NodeRepository`/`ConnectionRepository` (nomes distintos por
  causa da associação JPA em `Node` vs coluna UUID direta em `Connection`).

Validação: **131 testes aprovados** (inclui 11 de integração do grafo —
`WorkflowVersionGraphIntegrationTests` — e testes unitários de
`validateGraphData` em `WorkflowVersionGraphUnitTests`; Docker PostgreSQL
`:5433`; 0 failures, 0 errors, 0 skipped).

---

## O que NÃO está implementado (ainda)

- ~~Entidades Java/JPA de domínio e repositories~~ — **IMPLEMENTADOS** (Prompt 4: 8 entidades + 8 repositories)
- ~~Services, DTOs e controllers de domínio~~ — **IMPLEMENTADOS para workflows** (Prompt 7: `WorkflowService`, DTOs, `WorkflowController`; Prompt 8: `WorkflowVersionService`, DTO `WorkflowVersionResponse`, `WorkflowVersionController`; Prompt 14: DTOs `NodeDTO`/`ConnectionDTO`/`WorkflowVersionGraphDataDTO` + endpoints de grafo no `WorkflowVersionController`); **API de credenciais e demais recursos** continuam sem service/controller
- Criptografia de credenciais (`secret`)
- ~~Autenticação / JWT~~ — **IMPLEMENTADA** (Prompt 5: Bearer JWT stateless + BCrypt, endpoints `/api/auth/*` — ver seção “Autenticação”); ~~autorização de ownership~~ — **IMPLEMENTADA** (Prompt 6: `CurrentUser` + queries ownership-aware + política 401/403/404 — ver seção “Autorização”); **RBAC (roles)** continua **não implementado**
- ~~Telas de login/registro no frontend~~ — **IMPLEMENTADAS** (Prompt 10: `/login`, `/register`, sessão via `GET /api/auth/me`, token em `sessionStorage`, grupo `(app)` protegido por `RouteGuard`; CRUD de workflows e dashboard também conectados — ver `docs/frontend.md`)
- Gestão de credenciais, histórico de execuções e configurações na UI — as rotas existem como **placeholders estruturais** (`EmptyState`, sem chamada de API); o backend também ainda não expõe endpoints de credenciais nem de execuções
- Mensageria funcional (producers/consumers no código da aplicação — RabbitMQ é só infraestrutura)
- ~~Editor visual de workflows / XYFlow~~ — **base + primeira camada interativa + configuração + persistência IMPLEMENTADAS** (Prompt 11: canvas XYFlow e rota `/workflows/[id]/editor`; Prompt 12: **nodes e conexões** — 4 tipos visuais, biblioteca por botão, regras locais de conexão, remoção, aviso "Alterações nesta etapa não são salvas."; Prompt 13: **painel de configuração** — "Configuração do nó" com campos por tipo e validação local no blur; Prompt 14: **persistência do grafo** — save/load na versão `DRAFT` via graph API, dirty state e `beforeunload`); **validação completa e engine** continuam não implementados
- Conteúdo do workflow: modelação de nós/edges (`nodes`/`connections`) — **IMPLEMENTADA** no Prompt 14 (graph API `GET/POST …/versions/{versionId}/graph` + consumo pelo editor e gravação em `DRAFT` — ver seção “Graph API”); o CRUD (Prompt 7) segue gerenciando só `name`/`description`/`status` e a API de versões (Prompt 8) só `versionNumber`/`status`
- Edição/arquivamento de versões (a API do Prompt 8 publica `DRAFT → ACTIVE`; não há PUT/PATCH/DELETE de versão, regra de “único `ACTIVE`” nem transição para `ARCHIVED`) e `Workflow.status` continua fixo (a publicação de versão não o altera)
- Execution Engine e Worker
- Webhooks
- CI/CD / deploy / Kubernetes (a infra local Docker Compose existe; pipeline e publicação, não)
- Microsserviços (a arquitetura planejada é monólito modular)

---

## Documentação

Ver [`docs/README.md`](docs/README.md) para o índice e status da documentação.
