# Índice de Requisitos — Série de 26 Prompts

## Status dos Prompts

| ID | Status | Observações |
|----|--------|-------------|
| 1 | ✅ Concluído | Fundação do projeto |
| 2 | ✅ Concluído | não detalhado no repositório |
| 3 | ✅ Concluído | não detalhado no repositório |
| 4 | ✅ Concluído | Modelo de domínio JPA |
| 5 | ✅ Concluído | Autenticação Bearer JWT + BCrypt |
| 6 | ✅ Concluído | Autorização/ownership (política 401/403/404) |
| 7 | ✅ Concluído | API de workflows (/api/workflows) |
| 8 | ✅ Concluído | API de versões (/api/workflows/{id}/versions) |
| 9 | ✅ Concluído | App Shell |
| 10 | ✅ Concluído | Auth frontend + CRUD de workflows + dashboard |
| 11 | ✅ Concluído/Homologado | Editor visual base (xyflow) |
| 12 | ✅ Concluído | Nodes e conexões do editor |
| 13 | ✅ Concluído | Painel de configuração dos nodes |
| 14 | ✅ Concluído | Persistência do grafo (Graph Persistence) |
| 15 | ✅ Concluído/Homologado | Modelo D Híbrido Profissional (validação de workflow) |
| 16 | ⏸️ Bloqueado | Engine de execução — aguardando aprovação de publicação |
| 17 | 📋 Planejado | não detalhado no repositório |
| 18 | 📋 Planejado | não detalhado no repositório |
| 19 | 📋 Planejado | não detalhado no repositório |
| 20 | 📋 Planejado | não detalhado no repositório |
| 21 | 📋 Planejado | não detalhado no repositório |
| 22 | 📋 Planejado | não detalhado no repositório |
| 23 | 📋 Planejado | não detalhado no repositório |
| 24 | 📋 Planejado | não detalhado no repositório |
| 25 | 📋 Planejado | não detalhado no repositório |
| 26 | 📋 Planejado | não detalhado no repositório |

## Resumo

- **Concluídos/Homologados**: 15 (1–15)
- **Pendentes/Bloqueados**: 1 (16)
- **Planejados**: 10 (17–26)
- **Total**: 26 prompts

### Conclusões verificadas

**Prompts 1-15**: Concluídos conforme documentação em `docs/frontend.md` e `README.md`.

#### Prompts com detalhes documentados:

| Prompt | Documento Fonte |
|--------|-----------------|
| 4 | README.md - modelos JPA |
| 5 | README.md - autenticação JWT |
| 6 | README.md - política de autorização |
| 7 | README.md - API de workflows |
| 8 | README.md - API de versões |
| 9 | docs/frontend.md - App Shell |
| 10 | docs/frontend.md - auth + CRUD + dashboard |
| 11 | docs/frontend.md - editor visual base |
| 12 | docs/frontend.md - nodes e conexões |
| 13 | docs/frontend.md - painel de configuração |
| 14 | docs/frontend.md - persistência do grafo |

#### Prompts sem detalhes registrados:

- **Prompt 1**: Documentado como "fundação" minimalista
- **Prompt 2-3**: Não documentados detalhadamente no repositório
- **Prompt 15**: Detalhes em `.opencode/PROJECT_MEMORY.md` (seção anterior) e homologação recente

### Prompts 16-26

Não detalhados no repositório — devem ser inferidos a partir do contexto:

| Prompt | Descrição implícita |
|--------|---------------------|
| 16 | Engine de execução |
| 17 | Execuções/histórico |
| 18 | Credenciais (gestão de segredos) |
| 19 | Webhooks |
| 20 | Settings/Configurações avançadas |
| 21 | API consolidada/OpenAPI |
| 22 | Modelo de dados/banco dedicado |
| 23 | Mensageria (RabbitMQ) |
| 24 | Contrato de mensageria |
| 25 | Guias de operação/deploy |
| 26 | Documentação final |

**Nota**: Esta dedução é baseada em referências implícitas na documentação. Os detalhes reais só devem ser registrado quando houver documentação ou implementação correspondente.