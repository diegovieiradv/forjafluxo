# Status Atual — Forja Fluxo

## Estágio da série de prompts

| Prompt | Status | Detalhes |
|--------|--------|----------|
| 9 | ✅ Concluído | App Shell |
| 10 | ✅ Concluído | Autenticação + CRUD workflows + Dashboard |
| 11 | ✅ Concluído/Homologado | Editor visual base (xyflow) |
| 12 | ✅ Concluído | Nodes e conexões do editor |
| 13 | ✅ Concluído | Painel de configuração dos nodes |
| 14 | ✅ Concluído | Persistência do grafo (Graph Persistence) |
| 15 | ✅ Concluído/Homologado | Validação de workflow (Modelo D Híbrido Profissional) |
| 16 | ⏸️ Bloqueado | Engine de execução — aguardando aprovação de publicação |
| 17 | 📋 Planejado | ... |
| 18 | 📋 Planejado | ... |
| 19 | 📋 Planejado | ... |
| 20 | 📋 Planejado | ... |
| 21 | 📋 Planejado | ... |
| 22 | 📋 Planejado | ... |
| 23 | 📋 Planejado | ... |
| 24 | 📋 Planejado | ... |
| 25 | 📋 Planejado | ... |
| 26 | 📋 Planejado | ... |

## Contagens de testes

| Camada | Quantidade | Status |
|--------|------------|--------|
| Backend | 179 testes | ✅ Todos passando |
| Frontend | 150 testes | ✅ Todos passando |
| E2E (Playwright) | 12/12 testes | ✅ Todos passando |

## Portas configuradas

| Serviço | Porta | Uso |
|---------|-------|-----|
| PostgreSQL Windows (nativo) | 5432 | **NÃO USAR** — conflito |
| PostgreSQL Docker | 5433 | Desenvolvimento backend |
| Backend API | 8080 | Spring Boot |
| Frontend | 3000 | Next.js dev |
| RabbitMQ mgmt | 15672 | Infraestrutura apenas |

## Gates do Prompt 15.3 (preparação de publicação)

| Gate | Status | Observações |
|------|--------|-------------|
| 15.3.1 | ✅ Completo | Contagem de testes verificada |
| 15.3.2 | ✅ Completo | Revisão independente APROVADA COM RESSALVAS |
| 15.3.3 | ✅ Completo | npm audit = 0 após upgrade next 16.5.1 |
| 15.3.4 | ✅ Completo | Renomeação FlowForge → Forja Fluxo documentada (README, docs, screenshots com marca nova) |
| 15.3.5 | ✅ Completo | Repositório `forjafluxo` (dono: diegovieiradv), branch `master` |
| 15.3.6 | ✅ Completo | LICENSE MIT (arquivo novo, copyright 2026 Diego Vieira de Souza) |
| 15.3.7 | ✅ Completo | CI/CD — `.github/workflows/` (`ci-backend`, `ci-frontend`, `e2e` via `workflow_dispatch`) |
| 15.3.8 | ✅ Completo | Screenshots E2E em `frontend/e2e/artifacts/` (15 PNGs, marca "Forja Fluxo") |

## Renomeação oficial

- **Data**: 2026-12-14
- **Nova marca pública**: Forja Fluxo
- **Identificadores técnicos preservados**:
  - Pacotes Java: `com.flowforge.*`
  - Constantes: `FLOWFORGE_*`
  - JWT claims: `flowforge.token`, `ISSUER`, `service=flowforge`
  - Arquivos: migrations, container_names, variáveis de ambiente

## Pendências para publicação

- [x] Configurar repositório público `forjafluxo` (dono: diegovieiradv)
- [x] Branch padrão: `master`
- [x] CI/CD configurado (GitHub Actions: `ci-backend`, `ci-frontend`, `e2e`)
- [x] `docs/README.md` atualizado (Gate 5) + `docs/api.md` criado
- [x] Auditoria de dependências concluída (0 vulns)
- [x] Screenshots E2E versionados em `frontend/e2e/artifacts/`
- [x] E2E como workflow_dispatch manual

> **Atualização (2026-12-24)**: o `git remote` `origin`
> (`https://github.com/diegovieiradv/forjafluxo`) está configurado e a
> branch `master` está sincronizada com `origin/master` no commit
> `a914966`. O repositório foi confirmado **PUBLIC**. A nota acima registra
> o estado histórico anterior à configuração do remote.

## Status de homologação (Prompt 15)

- **Date**: 2026-12-14
- **Backend tests**: 179/179 passando
- **Frontend tests**: 150/150 passando
- **E2E tests**: 12/12 Playwright passando
- **Independent review**: APROVADO COM RESSALVAS
- **npm audit**: 0 vulnerabilidades (after next 16.5.1 upgrade)
- **Status**: HOMOLOGADO com ressalvas

## Decisão de arquitetura relevante

### Divergência URL Frontend/Backend (Prompt 15)

O frontend aceita URL vazia como `NEXT_PUBLIC_API_URL=""` (modo DRAFT permitido), enquanto o backend rejeita URL vazia como `INVALID_URL`. **O backend NÃO foi corrigido** — decisão explícita do usuário mantida.

## Status dos workflows GitHub Actions (após correção — 2026-12-24)

| Workflow | Run | Commit | Data | Status |
|----------|-----|--------|------|--------|
| CI Backend | #2 | `a914966` | 2026-12-24 | ✅ SUCCESS |
| CI Frontend | #2 | `a914966` | 2026-12-24 | ✅ SUCCESS |
| E2E Tests | #1 | `d5ad165` | 2026-12-22 | ❌ FAILURE (executado ANTES da correção) |

- **Correção aplicada** em `a914966`: propriedades `health-*` movidas para o
  bloco `options` do serviço `postgres` em `ci-backend.yml` e `e2e.yml`
  (propriedades top-level inválidas causavam a falha).
- **Pendência**: o E2E **não foi reexecutado após a correção** — o último run
  é anterior ao fix. Nova execução via `workflow_dispatch` é necessária.

## Transferência de executor (D-015)

- **Data**: 2026-12-28
- **Decisão**: o desenvolvimento passa a utilizar o **Dot** como executor, em
  substituição ao **OpenCode** (decisão do proprietário).
- **Situação**: trabalho legítimo consolidado e publicado antes da
  transferência; checkpoint `docs/checkpoints/002-checkpoint-publicacao-oficial.md`
  registra o ponto exato de retomada.
- **Estado do repositório na transferência**: branch `master` sincronizada com
  `origin/master`, HEAD `a914966`, 29 commits, repositório **PUBLIC**.