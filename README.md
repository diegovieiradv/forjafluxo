# FlowForge

**FlowForge** é uma plataforma de automação visual de workflows — concebida para permitir que usuários desenhem, configurem e executem fluxos de trabalho de forma visual (arrastar-e-soltar), conectando passos de automação em um canvas.

> **Estágio atual: Fundação (Prompt 1).** Este repositório contém apenas a fundação inicial: a espinha dorsal do frontend e do backend, com um único endpoint de health check. Nenhuma funcionalidade de domínio existe ainda.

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
| Banco de dados | PostgreSQL (+ Flyway) | **não implementado** |
| Mensageria | RabbitMQ | **não implementado** |
| Worker / Engine | Execution Engine + Worker assíncrono | **não implementado** |
| Auth | JWT / security | **não implementado** |
| Infra | Docker, CI/CD, deploy | **não implementado** |

---

## Estrutura atual

```
project-flowforge/
├── frontend/          # Next.js (App Router, TypeScript, Tailwind)
├── backend/           # Spring Boot (Maven, Java 21)
├── docs/              # Documentação do projeto
├── README.md
└── .gitignore
```

---

## Requisitos locais

Baseado nas versões reais deste ambiente:

- **Node.js** 22+ e **npm** 10+ (usados: Node 22.23.1, npm 10.9.8)
- **Java** 21 (usado: OpenJDK/Oracle 21.0.7)
- **Maven** 3.9+ (usado: 3.9.12)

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

## O que NÃO está implementado (ainda)

- Autenticação / autorização / JWT
- Banco de dados, migrations (Flyway/PostgreSQL)
- RabbitMQ / mensageria
- Editor visual de workflows / XYFlow
- Workflows de domínio (modelagem, nós, edges)
- Execution Engine e Worker
- Webhooks
- Docker / Docker Compose / CI/CD / deploy / Kubernetes
- Microsserviços (a arquitetura planejada é monólito modular)

---

## Documentação

Ver [`docs/README.md`](docs/README.md) para o índice e status da documentação.
