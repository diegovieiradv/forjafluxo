# Documentação — Forja Fluxo

Índice e status da documentação do projeto.

## Status

| Documento | Status |
|---|---|
| [`../README.md`](../README.md) | ✅ Ativo — identidade da marca (Forja Fluxo), visão geral, funcionalidades, tecnologias, arquitetura, instalação e execução, qualidade, roadmap, autor e licença |
| [`api.md`](api.md) | ✅ Ativo — contratos REST: autenticação (`/api/auth/*`), política de senha, autorização/ownership 401/403/404, API de workflows (paginação, ordenação, `ApiError`, mass assignment), API de versões `DRAFT → ACTIVE`, graph API (`WorkflowVersionGraphDataDTO`, política de erros do save), respostas 409/204 e variáveis de ambiente |
| [`frontend.md`](frontend.md) | ✅ Ativo — arquitetura frontend, identidade visual/tokens, App Shell, Sidebar, Topbar, componentes fundamentais, **autenticação**, **API client**, **CRUD de workflows**, **dashboard**, **editor visual (nodes, conexões, painel de configuração e persistência do grafo)**, SERVER/CLIENT boundary, rotas, environment, limitações, dívidas e validações (Prompts 9–14) |
| Este índice | ✅ Ativo |

## Planejado (ainda sem documento)

- Especificação OpenAPI (os contratos REST de auth, workflows, versões e grafo estão consolidados em [`api.md`](api.md); um documento OpenAPI/machine-readable continua pendente)
- Modelo de dados / banco (schema inicial coberto em [`api.md`](api.md); documento dedicado pendente)
- Modelo de workflows: execução (nós/edges, persistência do grafo e
  validação completa já estão cobertos — graph API e validação em
  [`api.md`](api.md), editor em `frontend.md`)
- Contrato de mensageria (RabbitMQ)
- Guias de operação e deploy

> Fundação inicial (Prompt 1): a documentação é intencionalmente mínima.
> Novos documentos serão adicionados conforme cada fase for implementada.
> Os contratos REST (auth Prompt 5, ownership Prompt 6, workflows Prompt 7,
> versões Prompt 8, grafo Prompt 14 e validação de workflow Prompt 15) estão
> consolidados em [`api.md`](api.md) — não exigem documento dedicado separado.
> O App Shell (Prompt 9), a integração frontend ↔ API (Prompt 10) e o editor
> visual — nodes, conexões, painel de configuração, persistência do grafo e
> validação (Prompts 11–15) — estão cobertos em `frontend.md`.
