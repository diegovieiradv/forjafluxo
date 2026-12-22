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

## Pendências para publicação

- [x] CONFIGURAR repositório `forjafluxo` no GitHub (dono: diegovieiradv)
- [x] VERIFICAR repo público `forjafluxo` (LICENSE MIT criada no Prompt 15.3)
- [x] CONFIGURAR CI/CD (GitHub Actions)
- [x] ATUALIZAR docs/README.md (+ docs/api.md, docs/frontend.md)
- [x] VERSIONAR screenshots E2E
- [x] CONFIGURAR workflow_dispatch para E2E

> Restam: commit/push (Git Manager) e confirmação do remote — esta cópia
> local não tem `git remote` configurado.