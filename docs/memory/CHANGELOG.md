# Changelog — Forja Fluxo

## Marcos da série de prompts

### Prompts 1-14 (fundo da fundação)

| Prompt | Data | Resumo |
|--------|------|--------|
| 1 | data não registrada na memória | Fundação do projeto — documentação intencionalmente mínima |
| 2 | data não registrada na memória | Não detalhado no repositório |
| 3 | data não registrada na memória | Não detalhado no repositório |
| 4 | data não registrada na memória | Modelo de domínio JPA |
| 5 | data não registrada na memória | Autenticação Bearer JWT + BCrypt |
| 6 | data não registrada na memória | Autorização/ownership (política 401/403/404) |
| 7 | data não registrada na memória | API de workflows (/api/workflows) |
| 8 | data não registrada na memória | API de versões (/api/workflows/{id}/versions) |
| 9 | data não registrada na memória | App Shell |
| 10 | data não registrada na memória | Autenticação + CRUD workflows + dashboard |
| 11 | data não registrada na memória | Editor visual base (xyflow) |
| 12 | data não registrada na memória | Nodes e conexões do editor |
| 13 | data não registrada na memória | Painel de configuração dos nodes |
| 14 | data não registrada na memória | Persistência do grafo (Graph Persistence) |

### Prompt 15 — Modelo D Híbrido Profissional

| Etapa | Data | Status | Detalhes |
|-------|------|--------|----------|
| Implementação | 2026-12-14 | ✅ Concluído | Backend 179 testes, Frontend 150 testes |
| Testes | 2026-12-14 | ✅ Aprovado | E2E 12/12 Playwright |
| Revisão | 2026-12-14 | ⚠️ APROVADO COM RESSALVAS | Revisão independente |
| Auditoria | 2026-12-14 | ✅ Limpa | npm audit = 0 (after next 16.5.1 upgrade) |
| Homologação | 2026-12-14 | ✅ Finalizado | Prompt 15 encerrado com ressalvas |

### Prompt 15.2 — Preparação de publicação (parte 1)

| Etapa | Data | Status |
|-------|------|--------|
| Contagem de testes verificada | 2026-12-14 | ✅ |
| Renomeação FlowForge → Forja Fluxo documentada | 2026-12-14 | ✅ |

### Prompt 15.3 — Preparação de publicação (parte 2) - ESTE GATE

Status atual (2026-12-14):

| Item | Status |
|------|--------|
| Gate 15.3.1 (contagem testes) | ✅ Concluído |
| Gate 15.3.2 (revisão independente) | ✅ Concluído |
| Gate 15.3.3 (npm audit) | ✅ Concluído |
| Gate 15.3.4 (renomeação) | ✅ Concluído |
| Gate 15.3.5 (repo forjafluxo / master) | ✅ Concluído |
| Gate 15.3.6 (LICENSE MIT) | ✅ Concluído |
| Gate 15.3.7 (CI/CD) | ✅ Concluído |
| Gate 15.3.8 (screenshots) | ✅ Concluído |
| Correção dos 4 bloqueadores do Gate 8 (B1–B4) | 🔄 Em revisão |

### Prompt 16 — Engine de execução (BLOQUEADO)

| Status | Detalhes |
|--------|----------|
| ⏸️ Bloqueado | Aguardando aprovação de publicação |

## Resumo de progresso

- **Total de prompts**: 26
- **Concluídos/Homologados**: 15 (57,69%)
- **Pendentes**: 1 (bloqueado aguardando aprovação)
- **Planejados**: 10

## Marco — Publicação oficial e correção de CI (24/12/2026)

| Item | Data | Status |
|------|------|--------|
| Repositório `forjafluxo` PUBLIC confirmado | 2026-12-24 | ✅ |
| Push de `master` sincronizada com `origin/master` (`a914966`) | 2026-12-24 | ✅ |
| Correção health-check `postgres` em `ci-backend.yml` e `e2e.yml` | 2026-12-24 | ✅ |
| CI Backend #2 (`a914966`) | 2026-12-24 | ✅ SUCCESS |
| CI Frontend #2 (`a914966`) | 2026-12-24 | ✅ SUCCESS |
| E2E Tests (executado antes da correção, `d5ad165`) | 2026-12-22 | ❌ FAILURE — reexecução pendente |
| Limpeza de imports (`E2E-01-editor-acesso.spec.ts`, `playwright.config.ts`) | 2026-12-28 | ✅ local |

## Marco — Transferência de executor (28/12/2026)

| Item | Data | Detalhes |
|------|------|----------|
| Decisão D-015 | 2026-12-28 | Executor **OpenCode → Dot** (determinação do proprietário) |
| Consolidação da memória | 2026-12-28 | `DECISIONS.md`, `CURRENT_STATUS.md`, `CHANGELOG.md` atualizados |
| Checkpoint de transferência | 2026-12-28 | `docs/checkpoints/002-checkpoint-publicacao-oficial.md` |

## Pendências para publicação

- [x] CONFIGURAR repositório `forjafluxo` no GitHub (dono: diegovieiradv)
- [x] VERIFICAR repo público `forjafluxo` (LICENSE MIT criada no Prompt 15.3)
- [x] CONFIGURAR CI/CD (GitHub Actions)
- [x] ATUALIZAR docs/README.md (+ docs/api.md, docs/frontend.md)
- [x] VERSIONAR screenshots E2E
- [x] CONFIGURAR workflow_dispatch para E2E
- [x] CONFIGURAR `git remote` e sincronizar `master` com `origin/master` (24/12/2026)
- [ ] REEXECUTAR E2E após a correção de CI (run atual é anterior ao fix `a914966`)