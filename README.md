# Forja Fluxo

**Forja Fluxo** é uma plataforma de automação visual de workflows — concebida para permitir que usuários desenhem, configurem e executem fluxos de trabalho de forma visual (arrastar-e-soltar), conectando passos de automação em um canvas.

> **Estágio atual: 15 de 26 etapas concluídas (57,69%).** Prompt 15 homologado com ressalvas. Os três workflows de CI foram aprovados na auditoria de 30/12/2026; a homologação definitiva segue bloqueada pelas pendências de segurança. Prompt 16 permanece bloqueado. [Evidências e estado atual](docs/memory/CURRENT_STATUS.md).

---

## Identidade

**Tagline:** Construa fluxos. Automatize processos.

Forja Fluxo é uma plataforma de automação visual que reúne a criação de workflows, sua execução e monitoramento em uma única interface. O projeto oferece um editor visual baseado em React Flow, onde os usuários podem conectar nós de automação (gatilhos, requisições HTTP, condições) e salvá-los versionados.

O **backend** é uma API REST Spring Boot que gerencia:
- Autenticação via JWT (HS256, 24h de expiração)
- CRUD de workflows com ownership by user
- Versionamento `DRAFT → ACTIVE`
- Graph API para persistência de nós e conexões

O **frontend** é uma aplicação Next.js (App Router) com:
- Componentes UI em Tailwind CSS
- Editor visual com React Flow
- Integração completa com a API REST

---

## Status do Projeto

| Etapa | Descrição | Status |
|-------|-----------|--------|
| 1-3 | Infraestrutura (Docker, PostgreSQL, RabbitMQ) | ✅ Concluído |
| 4 | Modelo de domínio JPA (8 entidades) | ✅ Concluído |
| 5 | Autenticação JWT + BCrypt | ✅ Concluído |
| 6 | Autorização/ownership (401/403/404) | ✅ Concluído |
| 7 | CRUD de workflows | ✅ Concluído |
| 8 | Versionamento de workflows | ✅ Concluído |
| 9 | App Shell (Sidebar + Topbar) | ✅ Concluído |
| 10 | Autenticação Frontend + CRUD + Dashboard | ✅ Concluído |
| 11 | Base do editor visual | ✅ Concluído |
| 12 | Nodes e conexões em memória | ✅ Concluído |
| 13 | Painel de configuração dos nodes | ✅ Concluído |
| 14 | Persistência do grafo (versão DRAFT) | ✅ Concluído |
| 15 | Documentação e testes E2E | ✅ Homologado |
| **16** | **Execution Engine + Worker** | ⏸️ Bloqueado |
| 17-26 | Webhooks, RBAC, métricas, histórico de execuções | 📋 Planejado |

---

## Funcionalidades

### Implementado e Verificado

| Funcionalidade | Descrição |
|----------------|-------------|
| **Auth JWT + BCrypt** | Login/Register com JWT HS256, 24h expiração, BCrypt para senhas |
| **Ownership 401/403/404** | Política anti-enumeração: 404 uniforme para recursos inexistentes/alheios |
| **CRUD Workflows** | `POST/GET/PUT/DELETE /api/workflows` com paginação (máx. 100) |
| **Versionamento** | Ciclo `DRAFT → ACTIVE` via `/api/workflows/{id}/versions` |
| **Graph API** | `GET/POST /.../graph` para persistência de nós e conexões |
| **Editor Visual** | React Flow com 4 tipos de nós (Manual, Webhook, HTTP, Condição) |
| **Validação de Workflow** | Badges por nó com status, botão "Ver nó" para detalhes |
| **Autenticação Frontend** | Token em `sessionStorage`, `AuthProvider` + `RouteGuard` |

### Homologado

| Teste | Status | Data |
|-------|--------|------|
| Suíte E2E Playwright | 12/12 specs | 14/12/2026 |
| Testes Backend | 179 testes | ✅ |
| Testes Frontend | 150 testes | ✅ |
| ESLint | 0 erros | ✅ |
| TypeScript | 0 erros | ✅ |
| Build | OK | ✅ |

### Planejado (não implementado)

- **Execution Engine** + **Worker** assíncrono
- **Webhooks** (gatilho via chamada HTTP externa)
- **Métricas agregadas** (cards de status no dashboard)
- **Histórico de execuções** na UI
- **RBAC** (papéis e permissões)
- **Publicação automática** de workflows
- **Gestão de credenciais** (armazenamento seguro)

---

## Tecnologias

| Camada | Tecnologia | Versão |
|--------|------------|--------|
| Frontend | Next.js | 16.5.1 |
| | React | 19.2.8 |
| | TypeScript | 5.9.3 |
| | Tailwind CSS | 4 |
| | ESLint | 9 |
| | Vitest | 4.1.12 |
| | Playwright | 1.63.0 |
| | @xyflow/react | 12 |
| Backend | Java | 21.0.7 |
| | Maven | 3.9.12 |
| | Spring Boot | 3.5.16 |
| | PostgreSQL | 17 (Docker) |
| | RabbitMQ | 4 (Docker) |
| | Flyway | via Spring Boot BOM |
| Infra | Docker Compose | — |
| | PostgreSQL | 17 Alpine |
| | RabbitMQ | 4 Management Alpine |

---

## Arquitetura

```mermaid
graph LR
    A[Frontend<br/>Next.js React Flow] -->|REST API| B[Backend<br/>Spring Boot]
    B -->|JDBC| C[(PostgreSQL<br/>17)]
    B -.-> D[(RabbitMQ<br/>4)]
    D -.-> E[Worker/Engine<br/>Planejado]
```

---

## Demonstração Visual

As imagens abaixo mostram o estado atual do editor e interface:

| Arquivo | Descrição |
|---------|-----------|
| `frontend/e2e/artifacts/E2E-01-editor-carregado.png` | Editor carregado com workflow |
| `frontend/e2e/artifacts/E2E-02-validacao-erros.png` | Validação com erros |
| `frontend/e2e/artifacts/E2E-03-validacao-sem-erros.png` | Validação sem erros |
| `frontend/e2e/artifacts/E2E-04-aviso-multiplos-gatilhos.png` | Aviso de validação |
| `frontend/e2e/artifacts/E2E-05-badge-erro.png` | Badge de erro no nó |
| `frontend/e2e/artifacts/E2E-06-sem-nodeId.png` | Validação sem nodeId (grafo vazio) |
| `frontend/e2e/artifacts/E2E-06-ver-no.png` | Modal "Ver nó" |
| `frontend/e2e/artifacts/E2E-07-validacao-sem-salvar.png` | Validação sem salvar |
| `frontend/e2e/artifacts/E2E-08-invalidacao.png` | Invalidação de validação |
| `frontend/e2e/artifacts/E2E-09-concorrencia.png` | Concorrência de validação |
| `frontend/e2e/artifacts/E2E-10-falha-500.png` | Falha 500 na validação |
| `frontend/e2e/artifacts/E2E-10-falha-comunicacao.png` | Falha de comunicação |
| `frontend/e2e/artifacts/E2E-11-editor-salvo.png` | Editor após salvar |
| `frontend/e2e/artifacts/E2E-11-editor-recarregado.png` | Editor recarregado |
| `frontend/e2e/artifacts/E2E-12-ui-a11y.png` | UI de acessibilidade |

---

## Instalação e Execução

### Pré-requisitos

- **Node.js** 22+ e **npm** 10+
- **Java** 21 (OpenJDK/Oracle)
- **Maven** 3.9+
- **Docker Desktop** com Docker Compose v2

### Passos

```powershell
# 1. Preparar variáveis de ambiente
copy .env.example .env    # PostgreSQL e RabbitMQ
copy frontend/.env.example frontend/.env.local
# Defina NEXT_PUBLIC_API_URL=http://localhost:8080

# 2. Iniciar infraestrutura
docker compose up -d       # PostgreSQL na porta 5433

# 3. Executar backend
cd backend
mvn spring-boot:run      # http://localhost:8080

# 4. Executar frontend
cd frontend
npm install
npm run dev              # http://localhost:3000
```

### Comandos Úteis

```powershell
# Testes Backend
cd backend && mvn test

# Testes Frontend
cd frontend && npm test

# Type-check
cd frontend && npx tsc --noEmit

# Lint
cd frontend && npm run lint

# Build
cd frontend && npm run build

# E2E (requer backend + frontend no ar)
cd frontend && npx playwright test
```

### Portas

| Serviço | Porta Host |
|---------|------------|
| Backend API | 8080 |
| PostgreSQL | 5433 |
| RabbitMQ AMQP | 5672 |
| RabbitMQ Management | 15672 |

---

## Qualidade

- **Testes Backend:** 179 testes (100% pass rate)
- **Testes Frontend:** 150 testes unitários
- **Testes E2E:** 12 specs Playwright (14/12/2026)
- **ESLint:** 0 erros
- **TypeScript:** 0 erros
- **npm audit (histórico 14/12/2026):** 0 vulnerabilidades após atualização. **Auditoria 15.4.8 de 30/12/2026:** 3 ocorrências em dependências de desenvolvimento (2 altas, 1 moderada); 0 em produção. [Auditoria e riscos pendentes](docs/memory/PROJECT_MEMORY.md#prompt-1548--homologação-técnica-e-segurança-30122026-brt). **Prompt 15.4.9:** npm audit e omit-dev retornaram zero; Maven/OSV 30 → 9 avisos únicos, todos remanescentes Spring. [Auditoria detalhada](docs/memory/SECURITY_AUDIT_15_4_9.md). Homologação definitiva segue bloqueada.
- **Revisão:** APROVADA COM RESSALVAS

---

## Roadmap

```
[✅] 15/26 etapas concluídas (57,69%)
```

| Etapa | Descrição | Status |
|-------|-----------|--------|
| 1-15 | (concluído) | ✅ |
| 16 | Execution Engine + Worker | ⏸️ Bloqueado |
| 17 | Webhooks | 📋 Planejado |
| 18 | Histórico de execuções | 📋 Planejado |
| 19 | Métricas agregadas | 📋 Planejado |
| 20 | RBAC (papéis) | 📋 Planejado |
| 21-26 | (planejados) | 📋 |

**Próximo marco:** Prompt 16 — Execution Engine + Worker.

---

## Troubleshooting

### Backend não inicia

Verifique se o PostgreSQL está rodando:
```powershell
docker compose ps
docker compose logs postgres
```

### Frontend não conecta ao backend

Certifique-se de que `NEXT_PUBLIC_API_URL` está definida em `frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8080
```

### Erro de porta 5433 já em uso

O PostgreSQL local do Windows usa a porta 5432. O Docker Compose usa 5433 para evitar conflito.

---

## Autor

**Diego Vieira de Souza** — graduando em Análise e Desenvolvimento de Sistemas

- [GitHub](https://github.com/diegovieiradv)
- [LinkedIn](https://www.linkedin.com/in/diego-vieira-de-souza/)
- [Portfolio](https://portfolio-diego-vieira.vercel.app)

**Competências demonstradas:**
- Full Stack (Java/Spring Boot + React/Next.js)
- APIs REST e GraphQL
- PostgreSQL e ORM (JPA/Hibernate)
- Testes automatizados (JUnit 5, Vitest, Playwright)
- Arquitetura de sistemas
- Segurança (JWT, BCrypt, ownership policies)
- Documentação técnica

---

## Licença

MIT — veja [LICENSE](LICENSE) para detalhes.