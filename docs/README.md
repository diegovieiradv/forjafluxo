# Documentação — FlowForge

Índice e status da documentação do projeto.

## Status

| Documento | Status |
|---|---|
| [`../README.md`](../README.md) | ✅ Ativo — visão geral, arquitetura planejada, como executar, infra local (Docker), banco de dados (PostgreSQL + Flyway), modelo de domínio JPA (Prompt 4), autenticação Bearer JWT + BCrypt (Prompt 5), autorização/ownership com política 401/403/404 (Prompt 6), API de workflows `/api/workflows` — endpoints, contrato, paginação, política de erros e ownership (Prompt 7), API de versões `/api/workflows/{workflowId}/versions` — endpoints, ciclo `DRAFT → ACTIVE` e decisões de design (Prompt 8), graph API `/api/workflows/{workflowId}/versions/{versionId}/graph` — contrato, validações, ownership e ciclo `DRAFT` (Prompt 14) e frontend conectado à API — autenticação, CRUD de workflows e dashboard (Prompt 10) |
| [`frontend.md`](frontend.md) | ✅ Ativo — arquitetura frontend, identidade visual/tokens, App Shell, Sidebar, Topbar, componentes fundamentais, **autenticação**, **API client**, **CRUD de workflows**, **dashboard**, **editor visual (nodes, conexões, painel de configuração e persistência do grafo)**, SERVER/CLIENT boundary, rotas, environment, limitações, dívidas e validações (Prompts 9–14) |
| Este índice | ✅ Ativo |

## Planejado (ainda sem documento)

- Especificação da API consolidada (os endpoints de auth, de workflows e de versões estão documentados no README raiz; um documento OpenAPI/dedicado continua pendente)
- Modelo de dados / banco (schema inicial coberto no README raiz; documento dedicado pendente)
- Modelo de workflows: validação completa e execução (nós/edges e persistência
  do grafo já estão cobertos — graph API no README raiz e editor em
  `frontend.md`)
- Contrato de mensageria (RabbitMQ)
- Guias de operação e deploy

> Fundação inicial (Prompt 1): a documentação é intencionalmente mínima.
> Novos documentos serão adicionados conforme cada fase for implementada.
> O modelo de domínio JPA (Prompt 4), a autenticação (Prompt 5), a autorização/ownership (Prompt 6),
> a API de workflows (Prompt 7), a API de versões (Prompt 8) e a graph API (Prompt 14) estão cobertos
> no README raiz — não exigem documento dedicado.
> O App Shell (Prompt 9), a integração frontend ↔ API (Prompt 10) e o editor visual — nodes,
> conexões, painel de configuração e persistência do grafo (Prompts 11–14) — estão cobertos em `frontend.md`.
