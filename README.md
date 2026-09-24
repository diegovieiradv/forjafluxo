# FlowForge

**FlowForge** é uma plataforma de automação visual de workflows — concebida para permitir que usuários desenhem, configurem e executem fluxos de trabalho de forma visual (arrastar-e-soltar), conectando passos de automação em um canvas.

> **Estágio atual: Fundação (Prompt 1) + infraestrutura local (Prompt 2) + banco de dados e migrations (Prompt 3) + modelo de domínio Java/JPA (Prompt 4).** O repositório contém a espinha dorsal do frontend e do backend (endpoint de health check), a infraestrutura local de desenvolvimento (PostgreSQL + RabbitMQ via Docker Compose), a camada de persistência: o backend **conecta ao PostgreSQL** (Spring Data JPA + Flyway), o schema inicial (8 tabelas) já foi criado e o **modelo de domínio JPA** (8 entidades + 8 repositories) está mapeado e validado via `ddl-auto=validate`. Ainda **não existem** autenticação, mensageria funcional nem editor visual — não há services/controllers de domínio nem funcionalidade de domínio exposta.

---

## Arquitetura planejada (ALTO NÍVEL — planejado, não implementado)

A visão de longo prazo é um **monólito modular** com frontend e backend separados, complementado por componentes assíncronos:

```
[ Frontend (Next.js) ]  --->  [ Backend (Spring Boot) ]  --->  [ RabbitMQ ]  --->  [ Worker / Engine ]
        |                              |
   editor visual                 API REST, domínio
   (planejado)                  (em construção)
```

**Importante:** RabbitMQ, Worker, Execution Engine e editor visual estão **planejados** e **não implementados**.

---

## Stack: planejado vs. hoje

| Camada | Planejado | Implementado HOJE |
|---|---|---|
| Frontend | Next.js + React + TypeScript + Tailwind, editor visual (XYFlow) | Next.js + React + TS + Tailwind, apenas página inicial de fundação |
| Backend | Java 21 + Spring Boot, modular | Java 21 + Spring Boot, endpoint `GET /api/health` |
| Banco de dados | PostgreSQL (+ Flyway) | Spring Data JPA + driver PostgreSQL + Flyway; migration `V1__create_initial_schema.sql` aplicada (**8 tabelas**); **8 entidades JPA + 8 repositories** no domínio (Prompt 4) |
| Mensageria | RabbitMQ | **infra local existe** (RabbitMQ 4 via Docker); aplicação **não conectada**; producers/consumers não implementados |
| Worker / Engine | Execution Engine + Worker assíncrono | **não implementado** |
| Auth | JWT / security | **não implementado** |
| Infra | Docker, CI/CD, deploy | Docker Compose local (PG + RabbitMQ) **implementado**; CI/CD, deploy e Kubernetes **não implementados** |

---

## Estrutura atual

```
project-flowforge/
├── frontend/          # Next.js (App Router, TypeScript, Tailwind)
├── backend/           # Spring Boot (Maven, Java 21)
│   ├── src/main/java/com/flowforge/domain/  # domínio JPA: model/, enums/, repository/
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
- **Migrations:** `backend/src/main/resources/db/migration/` — `V1__create_initial_schema.sql` (já aplicada).
- **Como verificar migrations aplicadas:** consultar `flyway_schema_history` (ex.: `SELECT version, description, success FROM flyway_schema_history;` via `psql`/`docker compose exec postgres ...`) ou rodar `mvn test`, que valida a aplicação (`MigrationAppliedTests`).
- **Pré-requisito:** PostgreSQL Docker ativo (`docker compose up -d`) antes de `mvn test` / `mvn spring-boot:run`.

**Estrutura criada (8 tabelas)** — schema SQL mapeado por entidades JPA (validado via `ddl-auto=validate`):

| Tabela | Propósito |
|---|---|
| `users` | Usuários do FlowForge (estrutura mínima para futura auth) |
| `workflows` | Fluxos pertencentes a usuários |
| `workflow_versions` | Snapshots/versões imutáveis de um workflow |
| `nodes` | Nós do grafo de uma versão de workflow |
| `connections` | Arestas entre nós (conexões do grafo) |
| `credentials` | Credenciais de integração por usuário |
| `executions` | Execuções de uma versão de workflow (histórico) |
| `node_executions` | Passo individual de cada execução (histórico por nó) |

Convenções: PKs UUID, timestamps `TIMESTAMPTZ`, JSONB em configs/execuções. `flyway_schema_history` registra **version 1 / success**.

**Limites desta etapa:** existem **schema SQL** e **entidades JPA** mapeadas e validadas (8 entidades + 8 repositories); **não existem** services/controllers de domínio, autenticação nem execução de workflows — são etapas futuras.

---

## O que NÃO está implementado (ainda)

- ~~Entidades Java/JPA de domínio e repositories~~ — **IMPLEMENTADOS** (Prompt 4: 8 entidades + 8 repositories)
- Services, DTOs e controllers de domínio (as entidades/repositories existem; a API de domínio, não)
- Criptografia de credenciais (`secret`)
- Autenticação / autorização / JWT
- Mensageria funcional (producers/consumers no código da aplicação — RabbitMQ é só infraestrutura)
- Editor visual de workflows / XYFlow
- Workflows de domínio (modelação, nós, edges)
- Execution Engine e Worker
- Webhooks
- CI/CD / deploy / Kubernetes (a infra local Docker Compose existe; pipeline e publicação, não)
- Microsserviços (a arquitetura planejada é monólito modular)

---

## Documentação

Ver [`docs/README.md`](docs/README.md) para o índice e status da documentação.
