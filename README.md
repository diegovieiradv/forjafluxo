# FlowForge

**FlowForge** é uma plataforma de automação visual de workflows — concebida para permitir que usuários desenhem, configurem e executem fluxos de trabalho de forma visual (arrastar-e-soltar), conectando passos de automação em um canvas.

> **Estágio atual: Fundação (Prompt 1) + infraestrutura local (Prompt 2).** O repositório contém a espinha dorsal do frontend e do backend (endpoint de health check) e a infraestrutura local de desenvolvimento (PostgreSQL + RabbitMQ via Docker Compose). A aplicação ainda **não está conectada** ao banco de dados nem à mensageria — não há funcionalidade de domínio.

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
| Banco de dados | PostgreSQL (+ Flyway) | **infra local existe** (PostgreSQL 17 via Docker); aplicação **não conectada**; migrations/Flyway não implementados |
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

- **PostgreSQL** — futuro banco de dados do backend.
- **RabbitMQ** — futura mensageria (fila entre backend e worker/engine).

> **Aviso:** frontend e backend **ainda não estão conectados** a estes serviços nesta etapa — apenas a infraestrutura local existe.

---

## O que NÃO está implementado (ainda)

- Autenticação / autorização / JWT
- Integração da aplicação com banco de dados (conexão, migrations Flyway/PostgreSQL)
- Mensageria funcional (producers/consumers no código da aplicação)
- Editor visual de workflows / XYFlow
- Workflows de domínio (modelação, nós, edges)
- Execution Engine e Worker
- Webhooks
- CI/CD / deploy / Kubernetes (a infra local Docker Compose existe; pipeline e publicação, não)
- Microsserviços (a arquitetura planejada é monólito modular)

---

## Documentação

Ver [`docs/README.md`](docs/README.md) para o índice e status da documentação.
