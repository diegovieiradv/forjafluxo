# Project Memory — Forja Fluxo (FlowForge)

**Fonte canônica: este arquivo substitui `.opencode/PROJECT_MEMORY.md`**

## Visão técnica atual

- Projeto FlowForge → **Forja Fluxo** (renomeação oficial 14/12/2026)
- Série de **26 prompts** — **15 de 26 implementados** (57,69%)
- **Prompt 15 concluído e HOMOLOGADO com ressalvas** (2026-12-14)
  - Backend: 179 testes
  - Frontend: 150 testes
  - E2E: 12/12 Playwright
  - Revisão independente: APROVADO COM RESSALVAS
  - npm audit: 0 vulns (upgrade next 16.5.1)
- **Prompt 15.2 concluído (preparação de publicação, parte 1)**
- **Prompt 15.3 EM REVISÃO** (preparação de publicação, parte 2 — gates
  15.3.5–15.3.8 concluídos; correção dos 4 bloqueadores do Gate 8 em
  andamento)
- **Prompt 16 BLOQUEADO** aguardando aprovação de publicação

## Progresso

**15 de 26 prompts (57,69%)** concluídos ou homologados.

| Status | Prompts |
|--------|---------|
| Concluído/Homologado | 1–15 |
| Pendente/Bloqueado | 16 |
| Planejado | 17–26 |

## Renomeação oficial

- **Marca pública**: Forja Fluxo (decisão do proprietário, 14/12/2026)
- **Identificadores técnicos preservados**:
  - Pacotes: `com.flowforge.*`
  - Constantes: `FLOWFORGE_*`
  - JWT claims: `flowforge.token`, `ISSUER`, `service=flowforge`
  - Arquivos: migrations, container_names, variáveis de ambiente

## Stack e arquitetura

- **Frontend** (`frontend/`): Next.js 16.5.1 (App Router) + TypeScript + React 19 + Tailwind v4
- **Backend** (`backend/`): Java 21 + Spring Boot 3.x + Flyway + PostgreSQL
- **Infra** (`docker-compose.yml`): PostgreSQL 17 em `localhost:5433`, RabbitMQ (management em 15672)

## Portas

| Serviço | Porta | Observação |
|---------|-------|------------|
| PostgreSQL Windows (nativo) | 5432 | **NUNCA usar/conflitar** |
| PostgreSQL Docker (backend) | 5433 | Ambiente de desenvolvimento |
| Backend API | 8080 | Spring Boot |
| Frontend | 3000 | Next.js dev |
| RabbitMQ mgmt | 15672 | Apenas infraestrutura |

## Autenticação

- **JWT HS256**, validade 24h (`app.jwt.expiry-seconds=86400`), sem refresh token
- Token armazenado em **`sessionStorage`** (`flowforge.token`)
- **Rejeitados para MVP**: `localStorage`, cookie `httpOnly` via BFF
- **Sem logout server-side** — backend stateless

## API client

- Cliente HTTP centralizado em `frontend/lib/api/client.ts`
- `NEXT_PUBLIC_API_URL` obrigatória — sem default
- Handler global único de 401
- Erros de rede: status `0` — **não destroem sessão**

## Contratos importantes

### Paginação e ordenação

- `GET /api/workflows`: paginação com `page` (default 0) e `size` (default 20, clamp [1, 100])
- **Ordenação FIXA**: `updatedAt DESC, id ASC` — sort do cliente é ignorado
- **404 uniforme** para recurso inexistente OU de outro usuário (anti-enumeration/anti-IDOR)

### Workflow payload

- Criação/edição: **apenas** `{ name, description? }`
- `status` e `userId` são derivados do servidor e proibidos por construção

### Registro

- `POST /api/auth/register`: retorna 201, **não autentica** (login é passo separado)

### Respostas 409 e 204 (detalhamento restaurado da memória anterior)

- **204** em `DELETE /api/workflows/{id}` bem-sucedido (sem corpo)
- **409** em:
  - `DELETE` de workflow **com execuções** (FK RESTRICT em `executions`) —
    mensagem fixa `Workflow has executions and cannot be deleted`;
  - **e-mail duplicado** no `POST /api/auth/register`;
  - **conflito de numeração de versão** (`UNIQUE (workflow_id, version_number)`
    + lock pessimista no workflow na criação);
  - **publicação de versão já `ACTIVE`** — `Workflow version already published`;
  - `POST …/graph` em versão **não mais `DRAFT`** — `Workflow version is not editable`
- **500** controlado: `Internal server error` sem stacktrace/SQL/IDs no corpo
  (detalhe só no log do servidor)

### Agregados

- **`totalElements` é o único agregado disponível** — o dashboard usa
  exclusivamente o `totalElements` do payload paginado como total global.
- **Não existem endpoints de métricas agregadas** no backend — nunca derivar
  contagens por status a partir de páginas parciais nem inventar números no front.

### Token em sessionStorage (rationale)

- Escopo **por aba** e expira ao fechar o navegador.
- **Imune a CSRF por construção** (não é cookie, não é enviado em requisições
  cross-site).
- **Risco de XSS assumido** nesta fase, com a mitigação **"nunca expor o
  token"**: só no header `Authorization`, nunca em URL, log, mensagem de erro,
  contexto React ou DOM.
- **Rejeitados para o MVP**: `localStorage` e cookie `httpOnly` via BFF;
  sem refresh token.

## Divergência URL (Prompt 15)

D-011: durante a edição DRAFT, `validateHttpRequestConfig` aceita URL vazia em `config.url` do node HTTP Request; ao validar o grafo, `WorkflowValidationService` rejeita essa string como `INVALID_URL`. `NEXT_PUBLIC_API_URL` é a URL-base da API e não faz parte desta decisão. **Comportamento preservado** — nenhuma alteração funcional.

## Identidade visual

- Dark theme: `#08080c`
- Accent: `#00d4aa` (contraste AAA 10.47:1)

## Decisões ativas

### Prompt 15 — Modelo D Híbrido Profissional

- Adotado conforme especificado
- Componentes: `WorkflowValidationSection`, `NodeValidationBadge`
- Arquivos preservados: `flow-rules.ts`, `node-properties-panel.tsx`
- **NÃO executado**: Prompt 16 (engine de execução)

## Gates de publicação (15.3.5–15.3.8) — CONCLUÍDOS

- [x] **15.3.5** — Repositório público: `forjafluxo` (dono: diegovieiradv),
      branch padrão `master`
- [x] **15.3.6** — LICENSE MIT (arquivo novo, copyright 2026 Diego Vieira de
      Souza)
- [x] **15.3.7** — CI/CD configurado (`.github/workflows/ci-backend.yml`,
      `ci-frontend.yml`, `e2e.yml` — E2E via `workflow_dispatch` manual)
- [x] **15.3.8** — Screenshots E2E em `frontend/e2e/artifacts/` (15 PNGs,
      marca "Forja Fluxo")
- [x] README.md atualizado (identidade, visão geral, funcionalidades,
      tecnologias, arquitetura, instalação, qualidade, roadmap, autor, licença)
- [x] `docs/README.md` atualizado (índice) + `docs/api.md` criado (contratos
      REST) + `docs/frontend.md` sincronizado com o código

> **Estado verificado em 24/12/2026**: `git remote` `origin`
> (`https://github.com/diegovieiradv/forjafluxo`) configurado; `master`
> sincronizada com `origin/master` no commit `a914966`; repositório **PUBLIC**;
> CI Backend ✅ e CI Frontend ✅ sobre `a914966`. As notas anteriores sobre
> working tree não commitado e ausência de remote registram o estado histórico
> anterior a essa verificação.

## Estado atual da série

| Prompt | Status | Detalhes |
|--------|--------|----------|
| 9 | ✅ Concluído | App Shell |
| 10 | ✅ Concluído | Auth + CRUD workflows |
| 11 | ✅ Concluído/Homologado | Editor base (xyflow) |
| 12 | ✅ Concluído | Nodes + conexões |
| 13 | ✅ Concluído | Painel de configuração |
| 14 | ✅ Concluído | Persistência do grafo |
| 15 | ✅ Concluído/Homologado | Validação workflow (com ressalvas) |
| 16 | ⏸️ Bloqueado | Engine de execução — aguarda aprovação |

## Detalhes dos Prompts 11–14 (migrados da memória anterior)

> Conteúdo restaurado da memória anterior que se perdeu na migração para o
> stub. Completude, não substituto: `docs/frontend.md` segue sendo a
> referência detalhada.

### Prompt 11 — Base do editor visual (commit `79a932a`)

- Dependência `@xyflow/react` `^12.12.0`; rota `/workflows/[id]/editor`.
- Componentes em `frontend/components/editor/`: canvas, header, workspace,
  node library (placeholder) e CSS. `ReactFlowProvider` escopado só no editor.
- `nodes = []`/`edges = []` intencionalmente vazios nesta etapa; `Controls` e
  `Background` presentes.
- Reorganização do route group `(pages)`: container `max-w-6xl` migrou para
  `app/(app)/(pages)/layout.tsx` para o editor ter largura total.
- Validações: lint/tsc/build OK, 37 testes frontend, regressão backend 102/102.
- Re-review APROVADO COM CORREÇÕES (4 MINOR) — foco na Node Library, z-index,
  export named e title.

### Prompt 12 — Nodes e conexões (commit `17228f1`)

- 4 tipos (`node.type` estável): `manualTrigger`, `webhookTrigger`,
  `httpRequest`, `condition` — blocos visuais, sem execução real.
- Handles: gatilhos só `out`; HTTP/Condição `in` + `out`.
- Arquivos: `flow-node-types.ts`, `flow-rules.ts` (puras), `flow-rules.test.ts`
  (27 testes), `node-components.tsx`.
- Regras locais: sem self-loop, sem duplicidade (comparada por campos), sem
  conexão entrando em gatilho, `Object.hasOwn` para tipo desconhecido,
  remoção remove edges incidentes nos dois sentidos.
- Estado **só em memória**: sem storage, sem autosave, sem graph API.
- Validações: lint/tsc/build OK, **64 testes** frontend; Reviewer APROVADO
  (0 BLOCKER / 0 MAJOR / 0 MINOR). **Backend não alterado; nenhuma migration.**

### Prompt 13 — Painel de configuração (commit `15fc193`)

- `FlowNodeData` é **union discriminada por `type`**; constantes
  `HTTP_METHODS`, `CONDITION_OPERATORS`, `DEFAULT_TIMEOUT_MS=30000`,
  `MAX_TIMEOUT_MS=300000`, `MAX_HEADER_COUNT=50`.
- Funções puras em `flow-rules.ts`: `getDefaultConfig`, `updateNodeConfig`
  (imutável), 4 validadores + dispatcher `validateNodeConfig`.
- Painel `node-properties-panel.tsx`: seleção derivada de
  `nodes.find(n => n.selected)`; coluna `≥ lg` / drawer `< lg` exclusivo com a
  biblioteca; validação local **no blur** com `role="alert"`/`aria-invalid`/
  `aria-describedby` — **nunca desabilita edição**.
- Condição inclui descrição opcional; operadores exibidos em **PT-BR**.
- Testes: **97** (64 + 33 novos); Reviewer 0 BLOCKER/0 MAJOR/0 MINOR;
  validação visual confirmada no navegador. **Backend intocado.**

### Prompt 14 — Persistência do grafo (commit `4bcf888`)

- Graph API `GET/POST /api/workflows/{workflowId}/versions/{versionId}/graph`
  na versão `DRAFT`; carregamento encadeado workflow → versão DRAFT → grafo;
  save explícito pelo botão **Salvar** (sem autosave).
- `graph-persistence.ts`: `serializeGraph`, `deserializeGraph` (com
  `discards` defensivos) e `graphSnapshot` (base do dirty state — flags de UI
  ficam de fora).
- IDs de aresta via `crypto.randomUUID()` (coluna `connections.id` é UUID).
- Proteção de ownership em cadeia; 400 (dados inválidos), 404 uniforme e 409
  (versão não-`DRAFT`) no save.
- Validações da época: backend **131/131**, frontend 113/113; hoje regressão
  backend **179** e frontend **150**.
- Limitação registrada: criação de conexão no E2E via callback, sem
  confirmação visual do arraste manual.

## Testes

- Backend: **179 testes** (unitários + integração)
- Frontend: **150 testes** (Vitest)
- E2E: **12 testes** (Playwright)

## Adoção do Prompt Mestre 2.3

Este projeto adota o **Prompt Mestre 2.3** como metodologia de desenvolvimento. A metodologia é externa/proprietária — referenciar, não inventar conteúdo.

## Dívidas técnicas conscientes

1. `isAbortError` duplicado em 5 lugares — extrair para `lib/utils/abort.ts`
2. `AuthField` reutilizado fora do domínio auth — genéricar para `FormField`
3. Aviso pós-cadastro via `window.location.search`
4. Token no browser: risco XSS assumido (mitigação: nunca expor token)
5. Divergência URL frontend/backend (decisão de 2026-12-14, via Prompt 15)

## Restrições e convenções

- **Porta 5432 é inviolável** — PostgreSQL nativo do Windows, não pode ser usada
- Não persistir valores de `FLOWFORGE_JWT_SECRET`, credenciais, connection strings
- Backend não expõe métricas agregadas — use `totalElements`
- Não inventar fatos: usar apenas dados documentados

## Transferência de executor (D-015, 2026-12-28)

- Executor: **OpenCode → Dot** (determinação do proprietário).
- Ponto exato de retomada: `docs/checkpoints/002-checkpoint-publicacao-oficial.md`.
- Pendência principal no ponto histórico de retomada: reexecutar o workflow E2E após `a914966` (run de 22/12/2026 anterior ao fix). Resolvida na auditoria de 30/12/2026 descrita abaixo.

**Resumo histórico (antes do Prompt 15.4.8):** fonte canônica da memória do projeto — 15/26 = 57,69% (Prompt 16
bloqueado; Prompt 15.3 em revisão; repositório PUBLIC com CI Backend/Frontend
aprovados, E2E pendente de reexecução). Executor: Dot (D-015). Leia/escreva
memória exclusivamente neste arquivo (e nos demais documentos de `docs/memory/`).

## Prompt 15.4.8 — homologação técnica e segurança (30/12/2026, BRT)

- Base auditada: `1b027c6a60ec7cbe13a507de45f00526641c2d0f`, `master`, 31 commits alcançáveis, repositório público `diegovieiradv/forjafluxo`. D-015 mantida; nenhuma implementação funcional. Progresso 15/26 (57,69%); Prompt 16 bloqueado.
- **Gate 1 concluído**: workflow E2E disparado manualmente em `master` e aprovado sobre a base auditada. PostgreSQL 17.12, porta host 5433, Hikari/Flyway, endpoint de saúde UP, package backend, instalação frontend/Chromium, build frontend e 12/12 Playwright (31,7 s). Não houve intervenção no PostgreSQL nativo de Windows.
- **Gate 2**: não houve falhas E2E nesta execução e nenhuma correção funcional foi necessária.

| Workflow | Execução oficial | Resultado |
|---|---|---|
| CI Backend | [52865870542](https://github.com/diegovieiradv/forjafluxo/actions/runs/52865870542) | SUCCESS — 179/179, zero falhas/erros/skips |
| CI Frontend | [52865870524](https://github.com/diegovieiradv/forjafluxo/actions/runs/52865870524) | SUCCESS — lint, 150/150 (8 arquivos), build, typecheck |
| E2E Tests | [52875117197](https://github.com/diegovieiradv/forjafluxo/actions/runs/52875117197) | SUCCESS — workflow_dispatch, 12/12 |

As três execuções correspondem ao mesmo SHA acima; 341 testes efetivos aprovados. Isso **não equivale à aprovação do Gate 3**.

### Gate 3 — Auditoria de segurança: bloqueado para homologação definitiva

- Maven `dependency:list` em checkout temporário isolado: BUILD SUCCESS, 105 artefatos resolvidos (incluídos escopos compile/runtime/test). Java 21.0.7, Maven 3.9.12. Stack efetivamente resolvida inclui Spring Boot 3.5.16, Framework 6.2.19, Security 6.5.11, Tomcat 10.1.55, Hibernate 6.6.53.Final, Flyway 11.7.2, Jackson 2.21.4, Nimbus JOSE JWT 9.37.4, PostgreSQL JDBC 42.7.11 e Log4j API 2.24.3.

<details>
<summary>Inventário Maven efetivamente resolvido (68 compile + 11 runtime + 26 test)</summary>

**compile**

```text
org.springframework.boot:spring-boot-starter-web:3.5.16
org.springframework.boot:spring-boot-starter:3.5.16
org.springframework.boot:spring-boot:3.5.16
org.springframework.boot:spring-boot-autoconfigure:3.5.16
org.springframework.boot:spring-boot-starter-logging:3.5.16
ch.qos.logback:logback-classic:1.5.34
ch.qos.logback:logback-core:1.5.34
org.apache.logging.log4j:log4j-to-slf4j:2.24.3
org.apache.logging.log4j:log4j-api:2.24.3
org.slf4j:jul-to-slf4j:2.0.18
jakarta.annotation:jakarta.annotation-api:2.1.1
org.yaml:snakeyaml:2.4
org.springframework.boot:spring-boot-starter-json:3.5.16
com.fasterxml.jackson.core:jackson-databind:2.21.4
com.fasterxml.jackson.datatype:jackson-datatype-jdk8:2.21.4
com.fasterxml.jackson.module:jackson-module-parameter-names:2.21.4
org.springframework.boot:spring-boot-starter-tomcat:3.5.16
org.apache.tomcat.embed:tomcat-embed-core:10.1.55
org.apache.tomcat.embed:tomcat-embed-websocket:10.1.55
org.springframework:spring-web:6.2.19
org.springframework:spring-beans:6.2.19
io.micrometer:micrometer-observation:1.15.12
io.micrometer:micrometer-commons:1.15.12
org.springframework:spring-webmvc:6.2.19
org.springframework:spring-context:6.2.19
org.springframework:spring-expression:6.2.19
org.springframework.boot:spring-boot-starter-validation:3.5.16
org.apache.tomcat.embed:tomcat-embed-el:10.1.55
org.hibernate.validator:hibernate-validator:8.0.3.Final
jakarta.validation:jakarta.validation-api:3.0.2
org.jboss.logging:jboss-logging:3.6.3.Final
com.fasterxml:classmate:1.7.3
org.springframework.boot:spring-boot-starter-data-jpa:3.5.16
org.springframework.boot:spring-boot-starter-jdbc:3.5.16
com.zaxxer:HikariCP:6.3.3
org.springframework:spring-jdbc:6.2.19
org.hibernate.orm:hibernate-core:6.6.53.Final
jakarta.persistence:jakarta.persistence-api:3.1.0
jakarta.transaction:jakarta.transaction-api:2.0.1
org.antlr:antlr4-runtime:4.13.2
org.springframework.data:spring-data-jpa:3.5.13
org.springframework.data:spring-data-commons:3.5.13
org.springframework:spring-orm:6.2.19
org.springframework:spring-tx:6.2.19
org.slf4j:slf4j-api:2.0.18
org.springframework:spring-aspects:6.2.19
org.aspectj:aspectjweaver:1.9.25.1
org.postgresql:postgresql:42.7.11
org.flywaydb:flyway-core:11.7.2
com.fasterxml.jackson.dataformat:jackson-dataformat-toml:2.21.4
com.fasterxml.jackson.core:jackson-core:2.21.4
com.fasterxml.jackson.datatype:jackson-datatype-jsr310:2.21.4
com.fasterxml.jackson.core:jackson-annotations:2.21
org.flywaydb:flyway-database-postgresql:11.7.2
org.springframework.boot:spring-boot-starter-security:3.5.16
org.springframework:spring-aop:6.2.19
org.springframework.security:spring-security-config:6.5.11
org.springframework.security:spring-security-web:6.5.11
org.springframework.boot:spring-boot-starter-oauth2-resource-server:3.5.16
org.springframework.security:spring-security-core:6.5.11
org.springframework.security:spring-security-crypto:6.5.11
org.springframework.security:spring-security-oauth2-resource-server:6.5.11
org.springframework.security:spring-security-oauth2-core:6.5.11
org.springframework.security:spring-security-oauth2-jose:6.5.11
com.nimbusds:nimbus-jose-jwt:9.37.4
com.github.stephenc.jcip:jcip-annotations:1.0-1
org.springframework:spring-core:6.2.19
org.springframework:spring-jcl:6.2.19
```

**runtime**

```text
org.hibernate.common:hibernate-commons-annotations:7.0.3.Final
io.smallrye:jandex:3.2.0
net.bytebuddy:byte-buddy:1.17.8
org.glassfish.jaxb:jaxb-runtime:4.0.9
org.glassfish.jaxb:jaxb-core:4.0.9
org.eclipse.angus:angus-activation:2.0.3
org.glassfish.jaxb:txw2:4.0.9
com.sun.istack:istack-commons-runtime:4.1.2
jakarta.inject:jakarta.inject-api:2.0.1
jakarta.xml.bind:jakarta.xml.bind-api:4.0.5
jakarta.activation:jakarta.activation-api:2.1.4
```

**test**

```text
org.springframework.boot:spring-boot-starter-test:3.5.16
org.springframework.boot:spring-boot-test:3.5.16
org.springframework.boot:spring-boot-test-autoconfigure:3.5.16
com.jayway.jsonpath:json-path:2.9.0
net.minidev:json-smart:2.5.2
net.minidev:accessors-smart:2.5.2
org.ow2.asm:asm:9.7.1
org.assertj:assertj-core:3.27.7
org.awaitility:awaitility:4.2.2
org.hamcrest:hamcrest:3.0
org.junit.jupiter:junit-jupiter:5.12.2
org.junit.jupiter:junit-jupiter-api:5.12.2
org.opentest4j:opentest4j:1.3.0
org.junit.platform:junit-platform-commons:1.12.2
org.apiguardian:apiguardian-api:1.1.2
org.junit.jupiter:junit-jupiter-params:5.12.2
org.junit.jupiter:junit-jupiter-engine:5.12.2
org.junit.platform:junit-platform-engine:1.12.2
org.mockito:mockito-core:5.17.0
net.bytebuddy:byte-buddy-agent:1.17.8
org.objenesis:objenesis:3.3
org.mockito:mockito-junit-jupiter:5.17.0
org.skyscreamer:jsonassert:1.5.3
com.vaadin.external.google:android-json:0.0.20131108.vaadin1
org.springframework:spring-test:6.2.19
org.xmlunit:xmlunit-core:2.10.4
```

</details>

- Consulta [OSV](https://api.osv.dev/v1/querybatch) para 105 coordenadas+versões: 105 resultados, **31 pares artefato/advisory, 30 avisos GHSA únicos** (10 críticos, 9 altos, 11 moderados), todos em artefatos de compilação. Contagem por versão afetada, **não** confirmação de explorabilidade no projeto. Avisos verificados também na GitHub Advisory Database. Nomes e severidades mantidos como publicados, com aplicabilidade preliminar baseada na revisão do código; nenhuma prova de exploração foi executada.

| Artefato resolvido | Avisos e severidade | Aplicabilidade, tratamento/correção candidata |
|---|---|---|
| `com.fasterxml.jackson.core:jackson-core 2.21.4` | [CVE-2026-89425](https://github.com/advisories/GHSA-7hhh-6rmp-j9qf) (alta); [CVE-2026-89407](https://github.com/advisories/GHSA-p6pp-m3f8-5c89) (alta) | API recebe JSON de clientes; risco de DoS de parsing/coerção deve ser tratado. Não se comprovou o caminho DataInput específico; DTO de posição usa double. Candidata correção Jackson 2.21.7 ou superior compatível. |
| `com.fasterxml.jackson.core:jackson-databind 2.21.4` | [CVE-2026-59889](https://github.com/advisories/GHSA-5gvw-p9qm-jgwh) (moderada); [CVE-2026-54515](https://github.com/advisories/GHSA-5jmj-h7xm-6q6v) (moderada); [CVE-2026-91777](https://github.com/advisories/GHSA-cxp5-3px4-pw24) (alta); [CVE-2026-83557](https://github.com/advisories/GHSA-gx83-3vf8-gh7j) (moderada); [GHSA-mhm7-754m-9p8w](https://github.com/advisories/GHSA-mhm7-754m-9p8w) (moderada); [CVE-2026-68497](https://github.com/advisories/GHSA-q4xh-88c3-wmh7) (alta); [CVE-2026-77310](https://github.com/advisories/GHSA-vvgp-rfg2-7rr6) (moderada); [CVE-2026-19032](https://github.com/advisories/GHSA-wjgm-6hv5-3cvf) (moderada); [CVE-2026-91776](https://github.com/advisories/GHSA-wv8q-qhhj-9h54) (alta) | Sem uso anotado/configurado de views, identidade JSON, tipos polimórficos, InetAddress, Path ou tipos XML vulneráveis identificado. Mapas de configuração recebem JSON; risco residual e regressão necessários. Candidata correção Jackson 2.21.7 ou superior compatível. |
| `org.apache.logging.log4j:log4j-api 2.24.3` | [CVE-2026-49844](https://github.com/advisories/GHSA-qv9r-c865-cp47) (moderada) | Backend usa bridge Log4j→SLF4J/Logback; sem MapMessage/JsonTemplateLayout identificados. Candidata correção família 2.25.5 ou superior compatível. |
| `org.apache.tomcat.embed:tomcat-embed-core 10.1.55` | [CVE-2026-55956](https://github.com/advisories/GHSA-5v3h-fjv2-54fg) (moderada); [CVE-2026-65905](https://github.com/advisories/GHSA-9xv2-5v5q-p794) (crítica); [CVE-2026-65637](https://github.com/advisories/GHSA-f525-44xv-f2qj) (crítica); [CVE-2026-65182](https://github.com/advisories/GHSA-gcx9-497g-6cp6) (crítica); [CVE-2026-68525](https://github.com/advisories/GHSA-h3x4-894j-xpx5) (crítica); [CVE-2026-53404](https://github.com/advisories/GHSA-h792-v28v-ppgr) (alta); [CVE-2026-118028](https://github.com/advisories/GHSA-hjgg-fgrg-v37h) (crítica); [CVE-2026-55276](https://github.com/advisories/GHSA-mqg3-r7h5-24x4) (crítica) | Tomcat embutido, API JWT, sem autenticação container FORM/DIGEST, RewriteValve, restrições web.xml ou HTTP/2/TLS/SNI configurados identificados. Atualização candidata da família Tomcat 10.1.x ≥ 10.1.62, confirmar compatibilidade/advisories. |
| `org.postgresql:postgresql 42.7.11` | [CVE-2026-54291](https://github.com/advisories/GHSA-j92g-9f8w-j867) (alta) | JDBC local de testes sem configuração channelBinding=require, portanto condição específica não observada. Candidato 42.7.12 ou superior compatível. |
| `org.springframework.boot:spring-boot-autoconfigure 3.5.16` | [CVE-2026-59414](https://github.com/advisories/GHSA-qrf8-rpgm-gx6r) (crítica) | Sem EndpointRequest/PathRequest identificados: SecurityConfig usa matchers explícitos e `anyRequest().authenticated()`. Aviso não oferece correção comunitária na série 3.5; avaliar migração autorizada. |
| `org.springframework.security:spring-security-core 6.5.11` | [CVE-2026-59276](https://github.com/advisories/GHSA-vj7f-9q44-g5xv) (moderada) | Mesmo CVE do artefato web (não duplicar na contagem); aplicabilidade exata não demonstrada. Sem fix comunitário na linha 6.5 no aviso. |
| `org.springframework.security:spring-security-web 6.5.11` | [CVE-2026-59273](https://github.com/advisories/GHSA-jvvm-h938-83p5) (moderada); [CVE-2026-59276](https://github.com/advisories/GHSA-vj7f-9q44-g5xv) (moderada) | Sem ELRequestMatcher identificado. Comparação temporal: aplicabilidade exata não demonstrada; avaliar com o fornecedor e regressão de segurança. |
| `org.springframework:spring-beans 6.2.19` | [CVE-2026-59282](https://github.com/advisories/GHSA-96vf-qc2m-7q49) (alta) | Sem `@ModelAttribute`/data binding de caminhos de propriedades identificado; DTOs `@RequestBody`; não se afirma ausência absoluta de exploração. |
| `org.springframework:spring-web 6.2.19` | [CVE-2026-47889](https://github.com/advisories/GHSA-53cv-4frm-9p27) (alta); [CVE-2026-59281](https://github.com/advisories/GHSA-549f-4rpc-3rw9) (moderada) | Sem Jetty/WebFlux ou renderização HTML de `EscapedErrors` identificados; API REST com respostas JSON. Revisar exposição e atualização comunitária da família Spring. |
| `org.springframework:spring-webmvc 6.2.19` | [CVE-2026-59313](https://github.com/advisories/GHSA-cqhh-73qg-8434) (crítica); [CVE-2026-47890](https://github.com/advisories/GHSA-j9f9-w8pj-32f8) (crítica); [CVE-2026-47884](https://github.com/advisories/GHSA-pc63-qcmh-9cmg) (crítica) | Sem SSE, fragmentos de view ou XsltView identificados; REST. Fix comunitário nos avisos: Spring Framework 7.0.9 ou posterior compatível. |

- Frontend: `npm audit --package-lock-only --json` exit 1 — **3 ocorrências** (2 altas, 1 moderada) e `--omit=dev` exit 0 — **0 vulnerabilidades de produção**. `jsdom@26.1.0` (dev, alto por dependência de `parse5@7.3.0`, [CVE-2026-133245](https://github.com/advisories/GHSA-wp8c-jm64-5g84), correção parse5 ≥8.1.1; npm sugere jsdom 31.3.0, mudança major que exige validação), e `minimatch@11.0.13` (dev transitivo em typescript-eslint, [CVE-2026-162207](https://github.com/advisories/GHSA-p9q2-3w37-w9wr), moderada; correção ≥11.0.25). São 2 advisories e 3 ocorrências por pacote; não confundir com produção nem ocultar risco de ferramenta de testes/lint. O resultado histórico de zero ocorrências não representa a auditoria atual.
- Credenciais: `gitleaks 8.30.1 git --redact=100 --log-opts=--all` exit 0 — 30 commits examinados pelo scanner, sem achados; grep de padrões de segredo nas 31 revisões alcançáveis, sem achados. Apenas `.env.example` e `frontend/.env.example` entre os arquivos de ambiente; defaults documentados de desenvolvimento não são credenciais de produção e não devem ser usados em produção. Nenhum valor de segredo foi registrado. Escopo não constitui garantia absoluta de ausência de segredos.
- **Risco residual**: as linhas Spring 3.5/6.2/6.5 têm avisos sem correção comunitária na mesma série; atualização de família (Boot 4/Framework 7/Security 7 compatíveis) pode exigir migração arquitetural/funcional e aprovação específica. Correções pontuais de Tomcat, Jackson, PG JDBC, Log4j e frontend devem ser propostas, testadas e auditadas antes de publicar. Não contratar suporte pago, atualizar indiscriminadamente ou alterar autenticação, sessão/token, interfaces nem D-011. Estado de vulnerabilidade não considerado resolvido.
- **Gate 4**: os resultados atuais dos três workflows e contagens estão comprovados; revisão independente do eventual ajuste de segurança permanece pendente. Nenhum patch de código produzido nesta rodada.
- **Gates 5–7**: registrar evidências da rodada nos documentos canônicos (memória preservada); checkpoint 001 intacto; checkpoint 002 distingue o registro histórico de transferência e o estado auditado. Checkpoint 003 somente após aprovação da homologação e dos gates, não criado. Nenhuma alteração funcional, deploy, force push ou Prompt 16.
- **Classificação técnica: HOMOLOGAÇÃO BLOQUEADA** pela pendência de segurança. Próxima ação: proprietário e Jarvis definem uma estratégia de correção/mitigação para advisories, autorizam escopo e revalidam os três workflows sobre a revisão final. Não avançar automaticamente.

## Prompt 15.4.9 — correção gradual de segurança (30/12/2026 BRT)

- Estado inicial: `master` `a87c00739fd6659cdd69309f48901ffd678fb0a7`, 32 commits, local/remoto iguais, checkout isolado limpo. D-016 registra opção B expressamente aprovada; preservados D-011, D-015 e progresso 15/26 (57,69%).
- Grupo Jackson: candidato 2.21.7 via propriedade BOM oficial do Spring Boot, Java 21/Maven 3.9.12, `mvn -B verify` 179/179 sem falhas/erros/skips. OSV 105 artefatos, 19 avisos únicos (11 históricos de Jackson não mais detectados). Candidato não finalizado: o mantenedor disponibilizou patch 2.21.10 em 12/12/2026 para avisos adicionais, incluindo CVE-2026-150521. Será validado nesta mesma linha LTS (não migração major).
- Grupo frontend minimatch: lockfile com 11.0.31 (era 11.0.13), `brace-expansion` 5.1.6 e `@isaacs/nonrecursive-glob-match` 1.1.14, sem mudanças no manifesto. Auditoria npm preliminar passa de 3 para 2 ocorrências dev; testes de regressão pendentes nesta atualização de continuidade.
- Infraestrutura de teste: PostgreSQL descartável isolado, sem volumes existentes, publicação exclusiva em loopback com porta dinâmica de teste; variáveis de ambiente somente durante os comandos. PostgreSQL nativo 5432 e container legítimo 5433 do proprietário não foram acessados, modificados ou interrompidos; configurações e CI continuam usando 5433.
- Correção estritamente documental da D-011 confirmada por `frontend/components/editor/flow-rules.ts` (`validateHttpRequestConfig`) e `backend/src/main/java/com/flowforge/workflow/WorkflowValidationService.java`; não trata a URL-base `NEXT_PUBLIC_API_URL`. Checkpoint 001 preservado integralmente; retificação incorporada à memória e será anotada no checkpoint 002.

- Tomcat provisório 10.1.62 + Jackson 2.21.7: `mvn -B verify` 179/179, OSV 105 artefatos/11 únicos; os 8 avisos Tomcat históricos deixam de ser detectados. Apache publicou 10.1.63 em 09/12/2026 para avisos adicionais, inclusive HTTP parsing e SNI; logo, 10.1.62 não será consolidado.
- pgJDBC 42.7.12: `mvn -B verify` 179/179, OSV 105 artefatos/10 únicos; GHSA-j92g-9f8w-j867 deixa de ser detectado. Conexão e integrações Flyway/JPA testadas em instância descartável. Migrações existentes não alteradas.
- Minimatch 11.0.31: `npm ci`, lint, Vitest 150/150, build e typecheck na ordem oficial da CI aprovados. Typecheck inicialmente executado antes do build retornou TS2304 LayoutProps (tipos Next gerados no build); repetição na ordem oficial resolveu sem alterações no código. Auditoria parcial 2 altas dev (parse5/jsdom), sem mudança de dependência de produção.
- Consolidação de aplicabilidade em [SECURITY_AUDIT_15_4_9.md](SECURITY_AUDIT_15_4_9.md). Nova consulta OSV do inventário original confirmou 105 respostas, 31 pares/30 avisos únicos. Reauditoria npm do lock original: exit 1, 3 ocorrências dev (2 altas, 1 moderada); `--omit=dev` exit 0, zero ocorrências.
- Log4j 2.25.5 (API e bridge para SLF4J alinhados): `mvn -B verify` 179/179, zero falhas/erros/skips; OSV 105 artefatos/9 avisos únicos, todos família Spring (10 pares). Sem Log4j Core e sem troca da arquitetura de logging. O candidato cumulativo não é a versão oficial final até terminar os patches suplementares Jackson/Tomcat e revisão.
- Frontend final: jsdom 26.1.0 → 31.3.0 (dev), parse5 7.3.0 → 8.1.1, minimatch transitivo 11.0.13 → 11.0.31. Registro npm confirma requisito Node `^22.22.2 || ^24.15.0 || >=26`, satisfeito localmente por 22.23.1; Vitest preservado. `npm ci`, lint, Vitest 150/150 (8 arquivos), Next build e `npx tsc --noEmit` após build aprovados; `npm audit` e `npm audit --omit=dev` exit 0, zero vulnerabilidades. Lock v3, 582 → 574 objetos, 45 objetos modificados/removidos/adicionados (todos dev, salvo manifesto raiz); runtime idêntico. Sem alterações em testes, layouts ou configurações. Gitleaks histórico 8.30.1: 31 commits examinados, nenhum vazamento, exit 0; arquivos de ambiente rastreados apenas `.env.example` e `frontend/.env.example`.
- Jackson final 2.21.10 escolhido pela cobertura oficial adicional. `mvn -B -Dtest=WorkflowValidationServiceUnitTests,WorkflowValidationIntegrationTests,WorkflowVersionGraphIntegrationTests test`: 59/59 sem falhas/erros/skips, OSV 105 artefatos/9 únicos, todos Spring. Testes de regressão completos do backend com este patch e Tomcat 10.1.63 em execução nesta atualização de continuidade.
- Backend final 179/179 verify sem falhas/erros/skips em Jackson 2.21.10/Tomcat 10.1.63/pgJDBC 42.7.12/Log4j 2.25.5; Java 21. `dependency:list`, `dependency:tree`, `help:effective-pom` concluídos. 105 artefatos (68 compile, 11 runtime, 26 test), 12 versões alteradas, demais 93 mesmos artefatos/versões/escopos. OSV 10 pares/9 avisos únicos Spring (4 críticos, 2 altos, 3 moderados por GHAD); 21 históricos deixam de ser detectados. Inventário completo e matriz individual em `SECURITY_AUDIT_15_4_9.md`. Spring oficial classifica CVE-2026-59313 como LOW, GHAD CRITICAL; condições SSE funcional/texto não presentes. Outros avisos remanescentes têm condições específicas ausentes no estado auditado, mas a série Spring permanece sem correção comunitária compatível e novos avisos oficiais suplementares exigem monitoramento/decisão do proprietário. Não há autorização para aceitar riscos, migrar major ou contratar suporte.
- Revisão independente real pelo responsável da sessão Dot: revisão de POM/manifest/lock, quatro propriedades de BOM alinhadas, todos os objetos do lock alterados dev, testes/regressões e escopo. Aprovação técnica dos dois commits de dependências, não de homologação definitiva.
- Commits técnicos publicados sem force: [`39df818e769fdb3a5f94f1b7aec128633347e443`](https://github.com/diegovieiradv/forjafluxo/commit/39df818e769fdb3a5f94f1b7aec128633347e443) somente POM; [`0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1`](https://github.com/diegovieiradv/forjafluxo/commit/0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1) somente manifest/lock dev. Staged explícito, diff check e Gitleaks staged exit 0 para cada. Push fast-forward de `a87c007` para `0a55ed5`; SHA técnico remoto verificado. PostgreSQL de teste descartável e volume próprio removidos; container legítimo 5433 permaneceu intacto e ativo.


### Validação oficial e estado de continuidade

Base oficial `a87c00739fd6659cdd69309f48901ffd678fb0a7` (32 commits). D-016: opção B aprovada; quatro grupos Java e dois de desenvolvimento frontend corrigidos sem alterar implementação, arquitetura, testes, migrations, contratos, autenticação/armazenamento de tokens ou workflows. Commits técnicos [`39df818e769fdb3a5f94f1b7aec128633347e443`](https://github.com/diegovieiradv/forjafluxo/commit/39df818e769fdb3a5f94f1b7aec128633347e443) e [`0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1`](https://github.com/diegovieiradv/forjafluxo/commit/0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1), publicados fast-forward em master. SHA técnico `0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1` (34 commits).

- [CI Backend 52879805584](https://github.com/diegovieiradv/forjafluxo/actions/runs/52879805584), job 163705467961: SUCCESS 179/179, 0 falhas/erros/skips, PostgreSQL 17.12, 5433.
- [CI Frontend 52879805571](https://github.com/diegovieiradv/forjafluxo/actions/runs/52879805571), job 163705468101: SUCCESS 150/150, lint/build/typecheck e 0 vulnerabilidades no npm ci; Node v22.24.0, atende jsdom.
- [E2E Tests 52879810580](https://github.com/diegovieiradv/forjafluxo/actions/runs/52879810580), job 163705489444: SUCCESS, `workflow_dispatch`, PostgreSQL 17.12, health UP real, frontend npm 0, build e 12/12 Playwright Chromium em 31,0 s.

341 testes oficiais aprovados sobre a mesma revisão técnica. Não confundir validação funcional com homologação definitiva. Maven/OSV: 105 artefatos, 31→10 pares, 30→9 avisos únicos (21 corrigidos históricos, 4 críticos/2 altos/3 moderados por GHAD remanescentes Spring). npm: 3 dev→0 e produção 0→0. Nenhum segredo encontrado no histórico/staged, sem supressão de alertas. Spring Boot 3.5.16, Framework 6.2.19 e Security 6.5.11 mantidos; sem migração major ou suporte pago. Matriz classifica os nove por condições ausentes no estado atual, mas a linha OSS encerrada e avisos oficiais suplementares mantêm risco residual; nova avaliação e decisão necessária do proprietário. **HOMOLOGAÇÃO BLOQUEADA**. Não criar CP003, não iniciar Prompt 16, não deploy. Progresso funcional inalterado: 15/26 (57,69%).

## Marco — Prompt 15.4.10: estudo controlado de migração Spring (30/12/2026 BRT)

Base `f7212dab63bf93125b1390ea227d0d596e228eef`, master (35 commits), D-017: opção B aprovada exclusivamente para estudo/documentação. D-016 histórica, D-011 e D-015 preservadas. [Estudo e matrizes completas](SPRING_MIGRATION_STUDY_15_4_10.md). Proposta não autorizada para implementação: Spring Boot 4.1.4 (Framework 7.0.12, Security 7.1.4, Java21), alternativa B incremental, OSS até 31/07/2027. Comparado com 4.2.1 (OSS até 31/12/2027) e 4.0.11 (último OSS). Reavaliar antes de julho. Jackson BOM padrão 3.1.9/2.21.9 exige pisos seguros propostos 3.1.10/2.21.10 quando aplicável, sem editar dependências agora. Avaliação preliminar de 45 avisos Spring, suplementares Tomcat e Jackson, compatibilidade e 7 etapas propostas, critérios e testes futuros. Nenhuma resolução real, compilação, teste, alteração técnica, operação em banco/container, criação de branch ou deploy. Referência histórica 341 aprovados, não resultados desta candidata. Planejamento concluído com ressalvas — candidato não validado e risco residual ainda requer aprovação. Homologação definitiva bloqueada; 15/26 (57,69%); CP003 não criado; Prompt16 não autorizado. Próxima ação: decisão do proprietário sobre versão/alternativa e escopo futuro, sem avanço automático.


## Prompt 15.4.11 — Etapa 1 preparatória (01/01/2027 BRT)
Referência master afc63e5fb8f42e6365de439374a1645d6af50833 (36 commits), branch isolada migration/spring-boot-4, D-018 opção A preparatória, estratégia B preservada. [Relatório de preparação e evidências](SPRING_MIGRATION_PREPARATION_15_4_11.md). Nova execução 341/341 (179 backend, 150 frontend, 12 E2E), npm audit 0/0; OSV 105 respostas, 10 pares/9 GHSA Spring históricos, suplementares pgJDBC pelo mantenedor requerem tratamento; sem aceitação unilateral. 4.1.4 candidata inicial, 4.2.1 alternativa, piso Jackson e decisão definitiva pendentes. PG descartável removido, 5432/5433 preservadas. Sem mudança técnica, migração, Etapa 2, merge, deploy ou CP003. Homologação e Prompt16 bloqueados; 15/26 (57,69%). Revisão independente favorável com ressalva de Docker conferido via evidências do executor; publicação documental autorizada exclusivamente na branch isolada, ainda não executada neste registro.


## Prompt 15.4.12 — Etapa 2.1 (01/01/2027 BRT)
D-019 opção A e complemento específico checker-qual runtime natural autorizado. Base migration/spring-boot-4 6894901175c9d5f7c1808b7cc02c391344cd2aef; commit técnico 266bab999543204155be7f4161353e6974be6858 (38 commits) somente POM pgJDBC42.7.12→42.7.15. Árvore 105→106, único transitivo novo autorizado checker-qual3.55.1 runtime MIT; demais versões e effective POM preservados. 16 avisos pgJDBC corrigidos por versão (não exploração); OSV 106/106, 10 pares/9 GHSA Spring históricos, npm0/0, Gitleaks sem leaks na cobertura informada. 341/341 novos locais e 341/341 oficiais no SHA técnico: [Backend 53211290552](https://github.com/diegovieiradv/forjafluxo/actions/runs/53211290552), [Frontend 53211290569](https://github.com/diegovieiradv/forjafluxo/actions/runs/53211290569), [E2E 53211313537](https://github.com/diegovieiradv/forjafluxo/actions/runs/53211313537); revisão independente favorável, PG descartável removido, 5432/5433 preservadas. [Matriz individual e evidências](PGJDBC_SECURITY_UPDATE_15_4_12.md). Master afc63e5fb8f42e6365de439374a1645d6af50833 intacta; CP001 e requisitos mantidos, CP003 proibido. Progresso 15/26 (57,69%), homologação definitiva bloqueada, Spring/Jackson/próxima etapa/Prompt16 não autorizados. ETAPA 2.1 CONCLUÍDA COM RESSALVAS.


## Prompt 15.4.13 — Etapa 2.2 (01/01/2027 BRT)
D-020 opção A, base migration/spring-boot-4 90b8f0e7386457d05e0d4b74a676186a53d41d24 (39 commits); master afc63e5fb8f42e6365de439374a1645d6af50833 intacta. [Diagnóstico e matriz completa](SPRING_DEPENDENCY_MIGRATION_15_4_13.md). POM candidato local Boot4.1.4, Framework7.0.12, Security7.1.4, Jackson3.1.10 nativo, PGJDBC42.7.15/checker3.55.1 preservados; 106→125 artefatos, OSV125 respostas zero pares. Cenário B: compile/test-compile/verify falharam na produção com 4 erros SecurityConfig Jackson2 ObjectMapper; nenhuma adaptação feita. Novos testes somente frontend150/150, npm0/0; backend0/179 e E2E0/12 bloqueados. Revisão independente favorável à publicação exclusivamente documental. POM candidato NÃO publicado, permanece local modificado, SHA256 61E46FC3D9AD9623CBF8DBE2917DAFF23E7D926CBCD9B8C936ADF15091A21D46, diff preservado, checkout sujo deliberado; CI documental corresponde stack antiga 3.5.16, não nova. CP001/REQ preservados, CP003 não criado. Progresso15/26 (57,69%), homologação e Prompt16 bloqueados; ETAPA 2.2 CONCLUÍDA COM RESSALVAS, diagnóstico não valida migração. Próxima etapa requer autorização específica Jackson3.

## Prompt 15.4.14 — Etapa 2.3 (01/01/2027 BRT)
D-021. Base migration/spring-boot-4 f2332b34a2cb7312140e5d4047f39a26d5583785 (40 commits); master afc63e5fb8f42e6365de439374a1645d6af50833 (36) preservada. Cenário A: ETAPA 2.3 VALIDADA LOCALMENTE — AGUARDANDO AUTORIZAÇÃO DE CONSOLIDAÇÃO E PUBLICAÇÃO. POM candidato byte-exato Boot4.1.4/Jackson3.1.10; 11 Java alterados exclusivamente nos imports, assertions, fixtures e lógica preservadas. Compilação e test-compile aprovados; verify 179/179, Vitest 150/150, Playwright 12/12 com backend candidato e PostgreSQL descartável: 341/341 novos testes locais, sem erros/falhas/skips/bloqueios. HTTP401 validado; 403 smoke direto do handler, não HTTP ponta a ponta. OSV 125 respostas sem pares; npm audits 0/0; lacunas de cobertura e segurança documentadas. Revisão independente favorável, com ressalvas: não reexecutou OSV e não comprovou cobertura exaustiva dos defaults JSON. POM e diffs preservados em backup durável, recursos efêmeros próprios limpos. Sem commit/stage/push/dispatch; remoto continua Boot3.5.16, CI da candidata não executada. CP001 e requisitos intactos, CP002 apenso, CP003 proibido. Progresso15/26 (57,69%); homologação e Prompt16 bloqueados. Aguardar autorização específica para consolidação/publicação; nenhuma nova etapa.
[Relatório completo e evidências](JACKSON3_MIGRATION_15_4_14.md)

## Prompt 15.4.15 — Consolidação da Etapa 2.3 (01/01/2027 BRT)
D-022 opção A, estratégia B. Base f2332b34a2cb7312140e5d4047f39a26d5583785 (40), master afc63e5fb8f42e6365de439374a1645d6af50833 (36) intacta. Candidato preservado; 18 arquivos auditados e backup adicional 18/18. POM byte-exato, onze Java imports-only, seis Markdown. Regressão nova local 179/150/12 = 341/341, zero falhas/erros/skips; OSV125/125 zero pares, npm0/0, Gitleaks sem leaks. Parecer independente favorável com ressalvas não impeditivas. Commit técnico único 0ea9ab8714476493daf9668ea11cf1fe69ace58b (41 commits), 12 arquivos (+34/-36) publicado por fast-forward exclusivamente migration/spring-boot-4. CI técnica 3/3 SUCCESS no mesmo SHA: Backend [53225150627](https://github.com/diegovieiradv/forjafluxo/actions/runs/53225150627) 179/179, Frontend [53225150612](https://github.com/diegovieiradv/forjafluxo/actions/runs/53225150612) 150/150, E2E manual [53225171366](https://github.com/diegovieiradv/forjafluxo/actions/runs/53225171366) 12/12 (30,3s), Boot4.1.4/PG17.12 real e health UP. HTTP401 real JSON; 403 não alcançável legitimamente nesta arquitetura sem RBAC, preservada evidência anterior direta do handler (não HTTP ponta a ponta); testes de ownership404 preservados. GHSA-268j-6pjg-73vh corrigido nas notas Jackson3.1.10, severidade/faixa integral não confirmada; não afirmar segurança absoluta. Nenhuma alteração técnica além do candidato. Consolidação documental preparada em seis arquivos para segundo commit/push e CI documental 2/2; seus SHA/resultados futuros ainda não conhecidos. CP001/REQ preservados, CP002 cumulativo, CP003 proibido, progresso15/26 (57,69%). Proibidos merge, deploy, Prompt16, próxima etapa e homologação definitiva. Próximo ponto: confirmar segundo commit e CI documental, aguardar auditoria Jarvis e autorização expressa.
[Relatório completo](JACKSON3_MIGRATION_15_4_14.md)

## Prompt 15.4.16 — Etapa 4.1 diagnóstica Spring Security 7 (01/01/2027 BRT)
D-023 opção A diagnóstico, estratégia B preservada. Errata expressa 23 restrições (seção14), demais regras intactas. Base migration/spring-boot-4 ebe84a0a73e610a1de9e4f6162e6e4d8ca945030 (42), master afc63e5fb8f42e6365de439374a1645d6af50833 (36) intacta. Histórico 15.4.15 oficialmente confirmado: técnico 0ea9ab8714476493daf9668ea11cf1fe69ace58b, runs 53225150627 backend179, 53225150612 frontend150, 53225171366 E2E12, CI3/3 e 341/341; documental ebe84a0a73e610a1de9e4f6162e6e4d8ca945030, runs 53225608066 backend179 e 53225607911 frontend150, CI2/2 e 329/329. Não são testes novos.
Revalidação nova local 179/150/12 = 341/341, zero falhas/erros/skips; 29 verificações HTTP avulsas: 401 inválido/adulterado/expirado e nbf futuro, owner200/outro404, CORS permitido200/negado403 (não handler), slash e métodos, sem cookies. JWT assinado localmente com chave efêmera sem exp/issuer diferente aceito conforme default, risco residual. Registro 73 bytes ASCII aceito DTO mas BCrypt retorna500 genérico, confirmado limite72 bytes também na 6.5.11: defeito preexistente, não regressão Security7. Sem 403 autorização HTTP legítimo, handler histórico preservado. Maven125 idênticos, OSV125/125 zero pares, npm0/0, Gitleaks41 commits examinados sem leaks; GHSA faixa/severidade integral não confirmadas, ressalvas e riscos não aceitos unilateralmente. Parecer independente favorável com ressalvas. Cenário B — DIAGNÓSTICO CONCLUÍDO COM RESSALVAS OU ADAPTAÇÕES NECESSÁRIAS, sem incompatibilidade impeditiva específica Security7. Recomendar B apenas P-01 validação de limite UTF-8 antes BCrypt, condicionada a decisão expressa sobre contrato; A manter, C investigar. Sem alterar código/contrato. CP001/REQ preservados, CP002 cumulativo, CP003 proibido; progresso15/26 (57,69%). Sem staging, commit, push, dispatch, merge, deploy, Prompt16, homologação. Próximo passo auditoria Jarvis e autorização específica do proprietário, não avançar automaticamente.
[Relatório completo](SPRING_SECURITY_AUDIT_15_4_16.md)

## Prompt 15.4.17 — Etapa 4.2 P-01 (01/01/2027 BRT)
D-024 opção B, apenas limite de cadastro72 bytes UTF-8 (8–128 caracteres subordinados, composição e demais validações preservadas), sem truncar/transformar, preservar BCrypt/hash/login. Base migration/spring-boot-4 ebe84a0a73e610a1de9e4f6162e6e4d8ca945030 (42), master afc63e5fb8f42e6365de439374a1645d6af50833 (36). Seis documentos 15.4.16 preservados, relatório diagnóstico SHA67AAD60A49143B420D8EE1D60A7E9719F01C49D6C93288F1F92A1B61D590DA5E intacto; backup PRE 8/8. Antes73 ASCII HTTP500/DB0 log BCrypt72 (preexistente 6.5.11/7.1.4); após HTTP400 JSON password: must be at most 72 bytes in UTF-8, DB0; 71/72 e multibyte72 válidos201; 73/128 e multibyte73 rejeitados400. Exatamente RegisterRequest + novo Utf8PasswordLimit e novo RegistrationPasswordLimitIntegrationTests (13 testes, 14 cenários, spy real never encode rejeitados/persistência zero, original intacto/legacy hash inalterado/login). Gitleaks fixture fictícia estática inicialmente sinalizada generic-api-key, convertida em dinâmica sem suprimir regra e regressão repetida. Final backend192/0/0/0, frontend150/8, E2E12/12 35,1s, 354/354 (341+13) local; HTTP20 adicionais, sem leak/cookie, ownership404 e Flyway checksums exatos. POM blob/árvores125 idênticas, OSV125/125 zero pares, npm audits0/0, Gitleaks sem leaks final, fontes oficiais revisadas, risco GHSA faixa/severidade não confirmada preservado. Parecer independente favorável. Frontend texto antigo permanece por R15, discrepância UX documentada; service direto hipotético fora @Valid não protegido pelo DTO; 403 autorização HTTP ponta a ponta não comprovado. R02–08 mantidos sem aceitação. docs/api somente política D024, REQ/CP001 intactos, CP002 cumulativo, CP003 proibido. Backup FINAL durável e recursos descartáveis limpos, serviços legítimos preservados. Cenário A — P-01 VALIDADA LOCALMENTE. Sem staging, commit, push, dispatch, merge, deploy, homologação, Prompt16 ou avance automático. Progresso15/26 (57,69%). Aguardar autorização expressa de consolidação/publicação após auditoria.
[Relatório completo](BCRYPT_PASSWORD_LIMIT_FIX_15_4_17.md)

## Prompt 15.4.18 — Etapa 4.3 consolidação P-01 (01/01/2027 BRT)
D-025 opção A, estratégia B; base ebe84a0a73e610a1de9e4f6162e6e4d8ca945030 (42 commits), master afc63e5fb8f42e6365de439374a1645d6af50833 (36) intacta. PRE8/8, FINAL81/81 anteriores verificados; 11 candidatos byte-exatos antes D025, novo PRESTAGE16/16, manifesto D863824155DB1DFDB13E6FFF3EDFDE2A181EEE313CDE2D37153001F60005D289. Três técnicos sem alteração adicional, oito documentos autorizados. Nova regressão local 192/150/12=354/354 (179 anteriores+13 novos; 14 cenários P01) sem falhas/erros/skips. 20 HTTP adicionais comprovam 71/72/UTF8=72 HTTP201, 73/128/UTF8>72 HTTP400 exato e DB0, login/hash/ownership preservados. POM/árvores125 idênticos, OSV125/125 zero pares, npm0/0, Gitleaks sem leaks. Revisão independente favorável com ressalvas não impeditivas. Commit técnico único 75214e9afc3407699ebe7fa688721b634a4da608 (43), 3 arquivos +274/-1, push FF exclusivamente migration/spring-boot-4. CI técnica 3/3 no mesmo SHA: [Backend53231098436](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098436) 192/192 (13 novos), [Frontend53231098419](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098419) 150/150, [E2E53231112292](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231112292) 12/12 (30,4s), Boot4.1.4/PG17.12 Health UP. Total oficial técnico354/354. D023/D024 e memória 15.4.15 preservados. API D024 e relatório diagnóstico15.4.16 byte-exatos; consolidação de oito docs para segundo commit e CI automática 2/2, SHA/resultado futuro não presumidos. Ressalvas: UX frontend antiga, service direto hipotético sem @Valid, 403 autorização HTTP não comprovado, defaults Jackson sem cobertura exaustiva, riscos R02–08 e GHSA severidade/faixa não confirmadas preservados. CP001/REQ intactos, CP002 apenso, CP003 inexistente, progresso15/26 (57,69%). Sem merge/deploy/Prompt16, terceira publicação, homologação ou avanço automático. Após CI documental aguardar auditoria Jarvis e autorização expressa.
[Relatório completo](BCRYPT_PASSWORD_LIMIT_FIX_15_4_17.md)

## Prompt 15.4.18.1 — Retomada documental controlada (D-026)
Opção A expressa, somente exceção histórica E01–E03, sem repetir etapa técnica. Ponto inicial HEAD/remoto real75214e9afc3407699ebe7fa688721b634a4da608 (43), pai ebe84a0, master afc63e5fb8f42e6365de439374a1645d6af50833 (36). Tracking antes ebe84a0 e atualizado por fetch explícito somente branch autorizada para75214e9, sem tocar working tree/stage/HEAD/master. Oito documentos staged, nenhum unstaged. PRESTAGE16/16 e FINAL parcial64/64 verificados; novo PRE 14 arquivos manifesto C6387B13D5CD151D25E50C98C864EACAA077F24C1002A5DAF8AA84098A939114. CI técnica histórica confirmada GitHub no SHA75214e9: [Backend53231098436](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098436)192, [Frontend53231098419](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098419)150, [E2E53231112292](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231112292)12, total354/354 3/3, não novos testes.
Bloqueio original Gate12: git diff --cached --check exit2 apenas três espaços finais históricos; E01 D07 linha9, E02 D07 linha43, E03 D06 linha53. Cada linha física, staged, PRESTAGE, FINAL parcial e histórico15.4.17 integralmente igual, exatamente um espaço ASCII0x20, nenhuma outra mensagem/alerta (6 linhas brutas = 3 cabeçalhos + 3 linhas de evidência). D026 autorizou preservar os 3, resultado real exit2 não ocultado nem convertido em zero, sem alterar configuração. Não autoriza quarto alerta nem exceções futuras. D01 API D024 SHA0C349EDBCF1D8637E28C494A66BE3B6059F9C439BA944AA3C7801B211F5A90E2 e D06 SHA67AAD60A49143B420D8EE1D60A7E9719F01C49D6C93288F1F92A1B61D590DA5E byte-exatos. D07 histórico original SHA35C33A8D3F10C3A3E4BB4FA65D477B838635789BD9F8472542710CE0D043A05A preservado como prefixo, versão acumulada antes retomada SHA CBC5405D5614D0E80C8153E7E1A42C4555349B41249DC2B20B21D5A23EE6EE1F. Oito docs somente, seis apêndices, CP001/REQ intactos, CP002 cumulativo, CP003 inexistente. Segundo commit/push documental depende revisão e controles finais, CI2/2 342/342 será confirmada depois, não antecipar SHA/resultado.
Progresso15/26 (57,69%), estratégia B, ressalvas UX frontend antiga, invocação direta AuthService sem @Valid, 403 ponta a ponta não comprovado, defaults Jackson sem cobertura exaustiva, riscos R02–08 e GHSA severidade/faixa incompletas preservados. Sem alteração técnica, repetir E2E/CI técnica, terceiro commit, master, merge/deploy, CP003, Prompt16 ou homologação. Aguardar auditoria e autorização sobre próxima etapa.
[Registro técnico cumulativo](BCRYPT_PASSWORD_LIMIT_FIX_15_4_17.md)
