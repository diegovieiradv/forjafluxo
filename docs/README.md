# Documentação — FlowForge

Índice e status da documentação do projeto.

## Status

| Documento | Status |
|---|---|
| [`../README.md`](../README.md) | ✅ Ativo — visão geral, arquitetura planejada, como executar, infra local (Docker), banco de dados (PostgreSQL + Flyway), modelo de domínio JPA (Prompt 4), autenticação Bearer JWT + BCrypt (Prompt 5), autorização/ownership com política 401/403/404 (Prompt 6) e API de workflows `/api/workflows` — endpoints, contrato, paginação, política de erros e ownership (Prompt 7) |
| Este índice | ✅ Ativo |

## Planejado (ainda sem documento)

- Especificação da API consolidada (os endpoints de auth e de workflows estão documentados no README raiz; um documento OpenAPI/dedicado continua pendente)
- Modelo de dados / banco (schema inicial coberto no README raiz; documento dedicado pendente)
- Modelo de workflows (nós, edges, execução)
- Contrato de mensageria (RabbitMQ)
- Guias de operação e deploy

> Fundação inicial (Prompt 1): a documentação é intencionalmente mínima.
> Novos documentos serão adicionados conforme cada fase for implementada.
> O modelo de domínio JPA (Prompt 4), a autenticação (Prompt 5), a autorização/ownership (Prompt 6)
> e a API de workflows (Prompt 7) estão cobertos no README raiz — não exigem documento dedicado.
