# Estudo de migração controlada do Spring — Prompt 15.4.10 / D-017

**PROPOSTA — NÃO AUTORIZADA PARA IMPLEMENTAÇÃO.** Estudo documental, 30/12/2026 (BRT). Homologação bloqueada, progresso funcional 15/26 (57,69%).

## 1. Base e escopo (Gate 1)

Repositório oficial público `diegovieiradv/forjafluxo`, branch `master`, baseline `f7212dab63bf93125b1390ea227d0d596e228eef`, 35 commits. `git status --short --branch` limpo, `git ls-remote origin refs/heads/master` igual ao HEAD local, checkout isolado. D-017 imediatamente registrada após conferir D-001–D-016; D-016 histórica, D-011/D-015 intactas. Prompt Mestre 2.3 e SMPCC preservados pelas regras incorporadas. CP001/002 e requisitos mantidos. Este estudo não altera código, dependências, configuração, teste, migration, banco, container, infraestrutura ou branch de implementação. Não executa Maven, testes ou migração candidata. Inventário: 56 arquivos Java produção, 25 testes, application.properties e duas migrations SQL. Análise estática de imports, classes, endpoints, entidades, repos, configurações, contratos e testes. Contexto anterior reconciliado no HEAD imutável: [memória](PROJECT_MEMORY.md), [decisões](DECISIONS.md), [requisitos](REQUIREMENTS_INDEX.md), [auditoria](SECURITY_AUDIT_15_4_9.md), [API](../api.md), [frontend](../frontend.md). Histórico oficial: 179 backend, 150 frontend, 12 E2E = 341 aprovados; npm 0, 30→9 avisos únicos. Referência, não validação do candidato.

## 2. Linhas estáveis, suporte e BOM nominal (Gate 2)

Fontes primárias: [Spring API de gerações](https://api.spring.io/projects/spring-boot/generations), [política](https://spring.io/support-policy/), [guia 4.0](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide), [4.1 release notes](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.1-Release-Notes), [4.2 release notes](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.2-Release-Notes). Consulta aos três BOMs Maven Central HTTP 200; versões nominais, não árvore resolvida.

| Linha/patch OSS | Release inicial/API — término OSS/API | Avaliação |
|---|---|---|
| 3.5.16 atual | 31/05/2025 — 30/06/2026 | Último patch OSS, sem suporte ativo |
| [4.0.11](https://spring.io/blog/2026/12/17/spring-boot-4-0-11-available-now/) | 30/11/2025 — 31/12/2026 | Último OSS anunciado, inadequado como alvo |
| [4.1.4](https://spring.io/blog/2026/12/17/spring-boot-4-1-4-available-now/) | 30/06/2026 — 31/07/2027 | ~7 meses OSS; seis meses de maturação, quarto patch; candidata principal por menor salto adicional |
| [4.2.1](https://spring.io/blog/2026/12/17/spring-boot-4-2-1-available-now/) | 30/11/2026 — 31/12/2027 | ~12 meses OSS, maior horizonte; linha jovem, primeiro patch, mudanças Framework 7.1/Security 7.2/Flyway12.11/logging |

Datas de calendário da API, não confundir com anúncios GA: 4.1.0 em 10/06 e 4.2.0 em 19/11/2026. Ambos patches anunciados 17/12. 4.3 milestone não elegível. Não escolher 4.2.0/4.1.3 (avisos de dezembro). A recomendação 4.1.4 não é aprovação. Reavaliar mensalmente versões, marco de revisão até maio/2027 (antes de julho), considerar 4.2.x se cronograma estender ou melhor segurança/compatibilidade comprovada, sem agendamento automático. Revalidar versão no início de futuro prompt.

[Requisitos 4.1](https://docs.spring.io/spring-boot/4.1/system-requirements.html) e [4.2](https://docs.spring.io/spring-boot/system-requirements.html): Java mínimo 17, suportado até 27; Maven ≥3.6.3; Servlet 6.1, Tomcat 11. Java21/Maven3.9.12 verificados no 15.4.9 suficientes. [Tomcat11 sem EOL definido](https://tomcat.apache.org/tomcat-11.0.x-eos.html). Sem suporte Enterprise.

[POM 4.0.11](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.0.11/spring-boot-dependencies-4.0.11.pom), [POM 4.1.4](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.1.4/spring-boot-dependencies-4.1.4.pom), [POM 4.2.1](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.2.1/spring-boot-dependencies-4.2.1.pom).

| Família | Atual 3.5.16 | 4.0.11 | 4.1.4 | 4.2.1 |
|---|---|---|---|---|
| Framework | 6.2.19 | 7.0.12 | 7.0.12 | 7.1.1 |
| Security | 6.5.11 | 7.0.10 | 7.1.4 | 7.2.1 |
| Data BOM | JPA 3.5.13 | 2025.1.10 | 2026.0.4 (JPA/Commons 4.1.4) | 2026.1.1 (4.2.1) |
| Hibernate | 6.6.53.Final | 7.2.26.Final | 7.4.18.Final | 7.4.18.Final |
| Jakarta Persistence/Servlet/Validation | 3.1.0 / 6.0 / 3.0.2 | 3.2.0 / 6.1.0 / 3.1.1 | idem | idem |
| Hibernate Validator | 8.0.3.Final | 9.0.3.Final | 9.1.6.Final | 9.1.6.Final |
| Tomcat | 10.1.63 | 11.0.30 | 11.0.30 | 11.0.30 |
| Jackson 3 padrão / Jackson 2 BOM | — / 2.21.10 | 3.1.9 / 2.21.9 | 3.1.9 / 2.21.9 | 3.1.9 / 2.21.9 |
| pgJDBC | 42.7.12 | 42.7.15 | 42.7.15 | 42.7.15 |
| Flyway | 11.7.2 | 11.14.1 | 12.4.0 | 12.11.0 |
| HikariCP | 6.3.3 | 7.0.2 | 7.0.2 | 7.1.0 |
| Log4j / Logback | 2.25.5 / 1.5.34 | 2.25.6 / 1.5.38 | 2.25.6 / 1.5.38 | 2.26.1 / 1.6.8 |
| AMQP (apenas BOM, futuro) | não integrado | 4.0.8 | 4.1.4 | 4.2.1 |
| Rabbit client | não resolvido | 5.27.1 | 5.37.1 | 5.37.1 |
| JUnit / Mockito | 5.12.2 / 5.17.0 | 6.0.3 / 5.20.0 | 6.0.3 / 5.23.0 | 6.1.3 / 5.24.0 |
| Nimbus JOSE JWT | 9.37.4 | não confirmado | 10.9.1 (POM Security JOSE) | 10.9.1 |
| Micrometer | 1.15.12 | não confirmado | 1.17.4 | 1.18.1 |

Metadados transitivos oficiais: [JOSE 7.1.4](https://repo.maven.apache.org/maven2/org/springframework/security/spring-security-oauth2-jose/7.1.4/spring-security-oauth2-jose-7.1.4.pom), [7.2.1](https://repo.maven.apache.org/maven2/org/springframework/security/spring-security-oauth2-jose/7.2.1/spring-security-oauth2-jose-7.2.1.pom), [Data 2026.0.4](https://repo.maven.apache.org/maven2/org/springframework/data/spring-data-bom/2026.0.4/spring-data-bom-2026.0.4.pom), [2026.1.1](https://repo.maven.apache.org/maven2/org/springframework/data/spring-data-bom/2026.1.1/spring-data-bom-2026.1.1.pom). RabbitMQ existe em compose, POM não tem starter AMQP; não antecipar integração. 4.2 tem mudança de starters AMQP 1.0, forwarded headers, APIs depreciadas removidas, buildpacks (não usados); 4.1 também remove APIs depreciadas. Vantagem 4.1 é manter Framework7.0 e menor conjunto de novas linhas, não garantia de ausência de regressões.

**Piso de segurança não negociável:** não carregar overrides 3.5 cegamente. Tomcat10→11 exige família 11.0.30 (patch oficial dezembro), pgJDBC42.7.15 supera 42.7.12, Log4j2.25.6/2.26.1 cobrem 2.25.5. **Jackson2.21.9 recua vs 2.21.10 e Jackson3.1.9 ainda afetado** por avisos corrigidos 3.1.10. Propor somente em futura etapa `jackson-bom.version=3.1.10` e se Jackson2 efetivamente presente `jackson-2-bom.version=2.21.10`; confirmados HTTP 200 no Maven Central [3.1.10](https://repo.maven.apache.org/maven2/tools/jackson/jackson-bom/3.1.10/jackson-bom-3.1.10.pom), [2.21.10](https://repo.maven.apache.org/maven2/com/fasterxml/jackson/jackson-bom/2.21.10/jackson-bom-2.21.10.pom). Reavaliar patch seguro na data da implementação, não executar agora.

## 3. Compatibilidade estática (Gates 3–7)

C = mudança API/pacote/starter comprovada pela documentação; H = hipótese de comportamento a validar. B/M/A = baixa/média/alta complexidade. Arquivos listados são potenciais alvos futuros, não alterados atualmente.

| Arquivo / classe / API | Atual → mudança/proposta | Tipo; risco/complex. | Testes futuros / fonte |
|---|---|---|---|
| `backend/pom.xml` parent, BOM, starters web/test/Flyway | Boot modular; usar starter-webmvc (substituir alias antigo) e companheiros webmvc-test/data-jpa-test/flyway-test quando necessário; starter-flyway com módulo PG obrigatório. Rever starter security/resource-server e overrides 3.5. Preservar Java21 e arquitetura. | C; A/M | compile/resolve/tree/effective-pom/scan; [guia Boot4](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide) |
| `FlowforgeApplication.java` / SpringApplication, `@SpringBootApplication` | API principal mantida, modularização pode mudar auto-config; nenhuma troca arquitetural. | H; M/B | boot/health; guia Boot4 |
| `application.properties` datasource/Flyway/JPA/JWT/CORS | porta 8080, FLOWFORGE_DB_URL/USER/PASSWORD, host PG5433, Flyway enabled+locations, ddl-auto=validate, open-in-view=false; preservar nomes/política, propriedades JSON só após aprovação, nunca DDL automático. | H; A/M | env isolado, Flyway validate, startup; guia Boot4 |
| `auth/config/SecurityConfig.java` authenticationEntryPoint/accessDeniedHandler/writeJsonError | Jackson2 `com.fasterxml.jackson.databind.ObjectMapper` injetado. Boot4 auto-configura `tools.jackson.databind.json.JsonMapper`, tipo diferente; adaptar import/injeção para mapper3 alinhado ou ponte oficial temporária autorizada. Envelope status/error/message, UTF-8/Content-Type idênticos. | C; A/M | 401/403 JSON, CORS e invalid token; guia Boot4 Jackson |
| `SecurityConfig.java` securityFilterChain | Lambda DSL, exatamente três caminhos permitAll (`/api/health`, `/api/auth/register`, `/api/auth/login`), `/api/auth/me` autenticado e `anyRequest().authenticated()`, Security7 usa PathPatternRequestMatcher e remove Ant/Mvc matchers. Não usa tipos removidos; verificar equivalência de paths, slash, dispatcher ERROR/FORWARD, métodos. | C/H; A/M | permitAll apenas três caminhos explícitos, `/api/auth/me` e todo restante autenticados, 401/403/404 e isolamento; [Security 7 web](https://docs.spring.io/spring-security/reference/6.5/migration-7/web.html) |
| `SecurityConfig.java` jwtEncoder/jwtDecoder/hs256SecretKey e `AuthService.java` | NimbusJwtEncoder(JWKSource/ImmutableSecret), NimbusJwtDecoder.withSecretKey, HS256, issuer/sub/expiração e BCrypt preservados; JWT stateless sem cookie/refresh; CSRF desabilitado exclusivamente por Bearer stateless sem cookie; CORS allowCredentials=false, origens explícitas sem *. Nimbus 10.9.1 transitivo, avaliar construtor ou builder oficial só adaptação técnica. `javax.crypto` JDK mantém pacote. | H; A/M | claims/TTL/algoritmo/token anterior-novo fixture, expirado/adulterado, BCrypt e CurrentUser; [Security migração](https://docs.spring.io/spring-security/reference/7.1/migration/), [Nimbus API](https://docs.spring.io/spring-security/reference/7.0/api/java/org/springframework/security/oauth2/jwt/NimbusJwtEncoder.html) |
| `CurrentUser.java`, `AuthController.java`, `AuthService.java`, LoginRequest/RegisterRequest/LoginResponse/UserResponse | Subject UUID, BCrypt, JWT, Jakarta @Valid, records e Instant; Validator 9.x pode mudar detalhe de mensagens/edge cases/EL. Preservar campos, status e validações. | H; A/M | AuthIntegrationTests/MeCurrentUserIntegrationTests/CurrentUserTests/UserPersistenceTests; guia Security/Hibernate |
| `AuthExceptionHandler.java`, `ApiError` e exceções auth/workflow | MethodArgumentNotValidException, HttpMessageNotReadableException, 409/404/400/500; Framework7/Jackson3 podem alterar exceções/mensagens. Garantir `{status,error,message}`, sem ProblemDetail involuntário/stacktrace. | H; A/M | ResourceNotFoundHandlerTests, malformed JSON, validação REST/ownership; guia Boot4 |
| `WorkflowController`, `WorkflowService`, `WorkflowRequest/Response` | CRUD, ownership, paginação Spring Data e ordenação fixa updatedAt DESC/id ASC; Data4/Framework7 podem mudar shape Page/queries. Não trocar DTO/shape sem aprovação. | H; A/M | WorkflowIntegration/Ownership, paginação e DELETE conflito; [Spring Data upgrade](https://docs.spring.io/spring-data/jpa/reference/commons/upgrade.html) |
| `WorkflowVersionController`, `WorkflowVersionService`, `WorkflowVersionResponse` | criação/listagem/publish/getGraphData/saveGraphData/validate; transações, limites, DRAFT/PUBLISHED, versões/concorrência, erros invariantes. | H; A/A | WorkflowVersionIntegration, GraphUnit/Integration, VersionOwnership, ValidationIntegration, concorrência |
| `WorkflowValidationService.java`, NodeDTO, ConnectionDTO, WorkflowVersionGraphDataDTO, ValidationIssue/Result | records/List/Map<String,Object>, double, UUID; Jackson3 pode mudar coerção/tipos, campos desconhecidos e null. Preservar D-011, códigos/ordem/associação dos avisos e todas as regras. | H; A/A | WorkflowValidationServiceUnit/ValidationIntegration/GraphIntegration, E2E-02/03/07/08 |
| `domain/model/{BaseEntity,User,Workflow,WorkflowVersion,Credential,Node,Connection,Execution,NodeExecution}.java` | Hibernate7/Jakarta3.2, UUID, Instant, enums STRING, `@JdbcTypeCode(SqlTypes.JSON)` em 6 campos Node/Connection/Execution/NodeExecution. `@JsonIgnore` continua com.fasterxml.jackson.annotation. Hibernate7.3+ suporta Jackson3; verificar seleção, JSONB, cascatas e schema; sem mudar migration. | C/H; A/A | persistência 8 classes, schema, round-trip dados; [Hibernate7.0](https://docs.hibernate.org/orm/7.0/migration-guide/), [7.3 JSON](https://docs.hibernate.org/orm/7.3/whats-new/), [7.4](https://docs.hibernate.org/orm/7.4/migration-guide/) |
| `domain/repository/*Repository.java`, WorkflowRepository JPQL/EntityGraph, WorkflowVersionRepository max | JpaRepository, derived queries, JPQL, ownership/versões; Hibernate7 HQL/DDL pode mudar. Preservar findByIdAndUser_Id/versões/transações, sem native queries ou mudanças de negócio. | H; A/M | OwnershipQueryIsolationTests, versioning/paging/locking e equivalência |
| `db/migration/V1__create_initial_schema.sql`, `V2__add_password_hash_to_users.sql` | Devem permanecer byte-idênticas. Flyway11→12, PG17, JDBC42.7.15/starter obrigatório; PG17 suportado gratuitamente, teste fresh/upgrade snapshot fictício e checksums; sem repair automático. Hikari7 pool testar. | C/H; A/M | MigrationAppliedTests/FlywaySchemaValidationTests; [Flyway suportados](https://documentation.red-gate.com/flyway/getting-started-with-flyway/system-requirements/supported-databases-and-versions) |
| 9 `src/test/java` com AutoConfigureMockMvc | `org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc` para `org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc`, starter-webmvc-test; import técnico, mesmas expectativas. | C; M/M | HealthController, Auth/Me, Workflow/Ownership, Validation, VersionGraph/Version/VersionOwnership; [Boot tests](https://docs.spring.io/spring-boot/4.1/reference/testing/spring-boot-applications.html) |
| 9 testes com imports Jackson2 | AuthIntegration, MeCurrentUser, WorkflowIntegration, WorkflowOwnership, WorkflowValidationIntegration, WorkflowValidationServiceUnit, WorkflowVersionGraphIntegration, WorkflowVersionIntegration, WorkflowVersionOwnership; ObjectMapper/JsonNode→tools.jackson, new ObjectMapper() revisar builder e mesmas configurações, métodos readTree/asX/get. | C/H; A/M | compile/test/fixtures, sem mudar asserts; guia Boot4/Jackson3 |
| `docker-compose.yml`, `.github/workflows/{ci-backend,ci-frontend,e2e}.yml` | PG17-alpine host5433, RabbitMQ infra apenas, JDK21 Maven verify Node22 e E2E manual. java -jar segue; sem mudança de infraestrutura por padrão. 5432 intocável. | H; M/B | 3 workflows oficiais, logs/health, sem deploy |
| `frontend/lib/api/{client,endpoints,errors}.ts`, token.ts, editor/flow-rules.ts, páginas e 12 E2E | Next16/React19/TS/React Flow, token sessionStorage, endpoints, mensagens, paginação e REST preservados; não alterar UI/layout/funcionalidade. D-011 config.url vazia DRAFT vs validação backend INVALID_URL, não NEXT_PUBLIC_API_URL. | H; A/M | 150 Vitest, Playwright12, contratos e D-011 |

Não comprovada incompatibilidade de compilação além dos tipos/pacotes/starter documentados; nenhuma compilação executada. APIs MVC/JWT principais documentadas, mas confirmar artefato e versão final. Não propor auth server, refresh token, cookies, ORM alternativo ou novo recurso. Nenhum arquivo frontend precisa mudar por padrão, falhas serão tratadas no backend.

### Jackson2→3 (Gate 4)

Jackson3 usa `tools.jackson` core/databind; annotations continuam `com.fasterxml.jackson.annotation`. Módulos JavaTime/JDK8 incorporados, JsonMapper auto-configurado difere ObjectMapper. Defaults datas/coerção/unknown properties/null/enum/UUID e limites/exceptions de parsing precisam fixtures. Boot `spring.jackson.use-jackson2-defaults=true` aproxima defaults, não garante equivalência. Módulo depreciado `spring-boot-jackson2` confirmado via Maven Central HTTP 200 [4.1.4](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-jackson2/4.1.4/spring-boot-jackson2-4.1.4.pom), [4.2.1](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-jackson2/4.2.1/spring-boot-jackson2-4.2.1.pom), `spring.jackson2.*` ponte temporária, não solução definitiva; [guia](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide#jackson-2-compatibility). Hibernate7.3+ seleciona Jackson2 quando ambas famílias presentes; verificar `hibernate.type.json_format_mapper` e ORM round-trip; evitar coexistência, não assumir equivalência de converters/injeção. Recomendo transição incremental com Jackson3 direto e compat defaults quando necessário, ponte Jackson2 só se impeditivo, restrita no tempo; versão segura 2.21.10+ se usada. Não ativar default polymorphic typing nem desabilitar limites. Fixtures: UUID, Instant UTC, null, enums, double/integer, unknown fields, arrays/nested config, grafo vazio/limite, malformed JSON, página e anti-enumeration; comparar semântica e contrato, testes exclusivamente futuros. [Jackson3.1 LTS](https://github.com/FasterXML/jackson/wiki/Jackson-Release-3.1).

## 4. Matriz de segurança preliminar (Gate 5)

Consultados individualmente 45 avisos oficiais Spring: nove históricos, 32 suplementares, quatro novos (59463–59466) da release dezembro. B=Boot 3.5.16, F=Framework 6.2.19, S=Security 6.5.11, M=Micrometer 1.15.12 na coluna de versões; faixas pertinentes à linha atual ou futura. Severidade mantenedor (GHAD após barra nos nove): C=crítica, A=alta, M=média, B=baixa. P=condição não encontrada por inspeção; N=versão/artefato/condição ausente. F+ = corrigido por versão prevista Framework 7.0.12/7.1.1; S+ = Security 7.1.4/7.2.1; B+ = Boot4.1.4/4.2.1. As correções de 7.0.x/7.1.x precedentes constam nos avisos, e a linha subsequente não integra a faixa afetada. Risco residual comum a cada linha: confirmar árvore real, preservar configuração, reavaliar em futuras funcionalidades. Não são correções implantadas nem testes de exploração.

| Identificador/fonte | Versão afetada | Severidade | Aplicabilidade atual | Fix OSS | Presença prevista nos dois candidatos |
|---|---|---|---|---|---|
| [CVE-2026-59414](https://spring.io/security/cve-2026-59414/) / [GHSA-qrf8-rpgm-gx6r](https://github.com/advisories/GHSA-qrf8-rpgm-gx6r) | B≤3.5.17 | C/C | P: EndpointRequest/PathRequest ausentes; matchers explícitos | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59273](https://spring.io/security/cve-2026-59273/) / [GHSA-jvvm-h938-83p5](https://github.com/advisories/GHSA-jvvm-h938-83p5) | S≤6.5.12 | M/M | P: ELRequestMatcher ausente | 7.1.3 / 7.0.9 | S+ |
| [CVE-2026-59276](https://spring.io/security/cve-2026-59276/) / [GHSA-vj7f-9q44-g5xv](https://github.com/advisories/GHSA-vj7f-9q44-g5xv) | S≤6.5.11 | M/M | P: Digest/token service/encoders listados e auth server ausentes; BCrypt JWT | 7.1.1 / 7.0.7 | S+ |
| [CVE-2026-59282](https://spring.io/security/cve-2026-59282/) / [GHSA-96vf-qc2m-7q49](https://github.com/advisories/GHSA-96vf-qc2m-7q49) | F≤6.2.19 | M/A | P: lista autopreenchível e binder específico ausentes | 7.0.9 | F+ |
| [CVE-2026-47889](https://spring.io/security/cve-2026-47889/) / [GHSA-53cv-4frm-9p27](https://github.com/advisories/GHSA-53cv-4frm-9p27) | F≤6.2.19 | M/A | N: WebFlux/Jetty ausentes | 7.0.9 | F+ |
| [CVE-2026-59281](https://spring.io/security/cve-2026-59281/) / [GHSA-549f-4rpc-3rw9](https://github.com/advisories/GHSA-549f-4rpc-3rw9) | F≤6.2.19 | M/M | P: errors JSON, não EscapedErrors HTML | 7.0.9 | F+ |
| [CVE-2026-59313](https://spring.io/security/cve-2026-59313/) / [GHSA-cqhh-73qg-8434](https://github.com/advisories/GHSA-cqhh-73qg-8434) | F≤6.2.19 | B/C | P: SSE funcional/texto não configurado | 7.0.9 | F+ |
| [CVE-2026-47890](https://spring.io/security/cve-2026-47890/) / [GHSA-j9f9-w8pj-32f8](https://github.com/advisories/GHSA-j9f9-w8pj-32f8) | F≤6.2.19 | B/C | P: SSE fragmentos de view ausentes | 7.0.9 | F+ |
| [CVE-2026-47884](https://spring.io/security/cve-2026-47884/) / [GHSA-pc63-qcmh-9cmg](https://github.com/advisories/GHSA-pc63-qcmh-9cmg) | F≤6.2.19 | M/C | P: XsltView inexistente | 7.0.9 | F+ |
| [CVE-2026-123897](https://spring.io/security/cve-2026-123897/) | F≤6.2.21 | A | P: initDirectFieldAccess/@InitBinder ausentes | 7.0.11 | F+ |
| [CVE-2026-123889](https://spring.io/security/cve-2026-123889/) | F≤6.2.21 | M | P: AbstractPdfStamperView ausente | 7.0.12 / 7.1.1 | F+ |
| [CVE-2026-123896](https://spring.io/security/cve-2026-123896/) | F≤6.2.21 | M | N: FreeMarker/SpringTemplateLoader ausentes | 7.0.12 / 7.1.1 | F+ |
| [CVE-2026-59451](https://spring.io/security/cve-2026-59451/) | F≤6.2.21 | M | P: VersionResourceResolver/content-based não configurado | 7.0.12 / 7.1.1 | F+ |
| [CVE-2026-123887](https://spring.io/security/cve-2026-123887/) | M≤1.15.14 | B | N: registry Datadog ausente | 1.17.4 / 1.16.10 | BOM 1.17.4/1.18.1 fix previsto |
| [CVE-2026-59402](https://spring.io/security/cve-2026-59402/) | S7.2.0/7.1≤3/7.0≤9 | M | N: 6.5 fora das faixas e auth server code grant ausente | 7.1.4 / 7.2.1 | S+ |
| [CVE-2026-59421](https://spring.io/security/cve-2026-59421/) | S7.2.0/7.1≤3/7.0≤9 | M | N: 6.5 fora das faixas, refresh rotation ausente | 7.1.4 / 7.2.1 | S+ |
| [CVE-2026-59423](https://spring.io/security/cve-2026-59423/) | S7.2.0/7.1≤3/7.0≤9 | M | N: 6.5 fora das faixas, device grant ausente | 7.1.4 / 7.2.1 | S+ |
| [CVE-2026-59448](https://spring.io/security/cve-2026-59448/) | S7.2.0/7.1≤3/7.0≤9 | B | N: 6.5 fora das faixas, dynamic client registration ausente | 7.1.4 / 7.2.1 | S+ |
| [CVE-2026-59458](https://spring.io/security/cve-2026-59458/) | S7.2.0/7.1≤3/7.0≤9 | M | N: 6.5 fora das faixas, atual só JWT stateless; preservar | 7.1.4 / 7.2.1 | S+ |
| [CVE-2026-59459](https://spring.io/security/cve-2026-59459/) | S7.2.0/7.1≤3/7.0≤9 | M | N: 6.5 fora das faixas, auth server client_secret_jwt ausente | 7.1.4 / 7.2.1 | S+ |
| [CVE-2026-59374](https://spring.io/security/cve-2026-59374/) | F≤6.2.20 | A | P: binder allowed/disallowedFields ausente | 7.0.11 | F+ |
| [CVE-2026-59394](https://spring.io/security/cve-2026-59394/) | F≤6.2.20 | M | P: UrlHandlerFilter ausente | 7.0.11 | F+ |
| [CVE-2026-59431](https://spring.io/security/cve-2026-59431/) | F≤6.2.20 | M | P: SpEL não confiável ausente; reavaliar engine futura | 7.0.11 | F+ |
| [CVE-2026-59391](https://spring.io/security/cve-2026-59391/) | F≤6.2.20 | M | N: broker STOMP relay não usado | 7.0.11 | F+ |
| [CVE-2026-59392](https://spring.io/security/cve-2026-59392/) | F≤6.2.20 | M | N: STOMP/SockJS ausente | 7.0.11 | F+ |
| [CVE-2026-59393](https://spring.io/security/cve-2026-59393/) | F≤6.2.20 | M | N: WebFlux/Aalto XML decoder ausente | 7.0.11 | F+ |
| [CVE-2026-59389](https://spring.io/security/cve-2026-59389/) | F≤6.2.20 | M | N: WebFlux multipart relay ausente | 7.0.11 | F+ |
| [CVE-2026-59418](https://spring.io/security/cve-2026-59418/) | F≤6.2.20 | M | N: streaming text WebFlux ausente | 7.0.11 | F+ |
| [CVE-2026-59429](https://spring.io/security/cve-2026-59429/) | F≤6.2.20 | B | P: PathPattern regex própria ausente | 7.0.11 | F+ |
| [CVE-2026-59390](https://spring.io/security/cve-2026-59390/) | F≤6.2.20 | M | N: WebSocket handler direto ausente | 7.0.11 | F+ |
| [CVE-2026-59398](https://spring.io/security/cve-2026-59398/) | F≤6.2.20 | M | P: content negotiation via parâmetros não configurada | 7.0.11 | F+ |
| [CVE-2026-59419](https://spring.io/security/cve-2026-59419/) | F≤6.2.20 | M | P: cliente HTTP/método vindo de usuário ausente; reavaliar engine | 7.0.11 | F+ |
| [CVE-2026-59411](https://spring.io/security/cve-2026-59411/) | B≤3.5.17 | C | N: Actuator/Cloud Foundry ausentes e segurança própria | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59409](https://spring.io/security/cve-2026-59409/) | B≤3.5.17 | M | N: Actuator heap dump ausente | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59413](https://spring.io/security/cve-2026-59413/) | B≤3.5.17 | M | N: Actuator health selector ausente; health próprio | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59372](https://spring.io/security/cve-2026-59372/) | B≤3.5.17 | B | N: Actuator sanitização ausente | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59373](https://spring.io/security/cve-2026-59373/) | B≤3.5.17 | M | N: Jedis/Redis ausente | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59407](https://spring.io/security/cve-2026-59407/) | B≤3.5.17 | M | P: build-image não usado; package java -jar | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59408](https://spring.io/security/cve-2026-59408/) | B≤3.5.17 | M | P: plugin start/JMX não usado | 4.1.3 / 4.0.10 | B+ |
| [CVE-2026-59400](https://spring.io/security/cve-2026-59400/) | S≤6.5.12 | M | N: ClientRegistration OAuth2 ausente | 7.1.3 / 7.0.9 | S+ |
| [CVE-2026-59329](https://spring.io/security/cve-2026-59329/) | S≤6.5.12 | B | N: autenticação reativa ausente | 7.1.3 / 7.0.9 | S+ |
| [CVE-2026-59463](https://spring.io/security/cve-2026-59463/) | B≤3.5.18 | M | N: WebFlux Actuator ausentes | 4.1.4 / 4.2.1 | B+ |
| [CVE-2026-59464](https://spring.io/security/cve-2026-59464/) | B≤3.5.18 | M | N: Cloud Foundry ausente | 4.1.4 / 4.2.1 | B+ |
| [CVE-2026-59465](https://spring.io/security/cve-2026-59465/) | Boot4.1≤3/4.2.0 | B | N: gRPC servlet ausente, atual 3.5 fora da faixa | 4.1.4 / 4.2.1 | B+ |
| [CVE-2026-59466](https://spring.io/security/cve-2026-59466/) | Boot4.1≤3/4.2.0/4.0.1–10 | M | N: Spring Session cookie WAR ausente, 3.5 fora da faixa | 4.1.4 / 4.2.1 | B+ |

A divergência CVE-2026-59313 (LOW do mantenedor / CRITICAL GHAD) continua registrada, não há SSE funcional/texto não estruturado. Sem autorização para aceitar riscos residuais.


### Avisos suplementares não Spring e pisos de segurança

Tomcat11.0.30 [corrige os avisos da release de dezembro](https://tomcat.apache.org/security-11.html) (anúncio 08/12), equivalentes a 10.1.63. Cada abaixo teve fix 10.1.63 na linha atual (conferir fonte Apache por CVE) e 11.0.30 na candidata. I=important, M=moderate, B=low, C=critical. F11=fix previsto 11.0.30 em ambas, risco residual verificação da árvore embed/core/el/websocket e testes, principalmente parsers HTTP. Não afirmar exploração.

| CVE-2026- | Apache | Condição/estado atual | Candidata |
|---|---|---|---|
| 94232 | M | strict SNI não configurado | F11 |
| 135103 | I | h2c não configurado | F11 |
| 133868 | I | HTTP/2 async não configurado | F11 |
| 132614 | I | HTTP/2 sendfile não configurado | F11 |
| 137918 | I | HTTP/2 stream não configurado | F11 |
| 136989 | I | HTTP/2 async não configurado | F11 |
| 135329 | I | AJP não configurado | F11 |
| 135281 | I | AJP não configurado | F11 |
| 137115 | I | AsyncContext dispatch não identificado | F11 |
| 137599 | M | context path normalization, superfície HTTP incerta | F11 |
| 136767 | B | parser HTTP superfície potencial | F11 |
| 138046 | B | WebDAV PUT/DELETE/PROPPATCH ausente | F11 |
| 136450 | B | WebDAV COPY/MOVE ausente | F11 |
| 136824 | B | WebSocket permessage-deflate não usado | F11 |
| 135902 | B | Remote*Valve não configurada | F11 |
| 118580 | B | LockOutRealm não usado | F11 |
| 133325 | C | Cluster TLS-PSK ausente (versões específicas 10.1.62/11.0.29) | F11 |
| 140028 | I | Cluster TLS UDP ausente | F11 |

Jackson é bloqueio preliminar concreto por versão no BOM bruto dos dois candidatos. Fonte [2.21.10](https://github.com/FasterXML/jackson/wiki/Jackson-Release-2.21.10), [3.1.10](https://github.com/FasterXML/jackson/wiki/Jackson-Release-3.1.10), [CVE-2026-150521](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-6rrf-47c2-6jh9). Atual 2.21.10 corrigido; BOM futuro 3.1.9/2.21.9 anterior ao fix. Não classificar candidato bruto seguro pelo OSV. Correção proposta: 3.1.10 e se 2 realmente presente, 2.21.10, reauditar árvore e mantenedores; jamais habilitar polimorfismo genérico. GHSA-268j-6pjg-73vh consta nas release notes mas sua severidade oficial individual não foi encontrada; reavaliar antes de implementar.

| Aviso | Família/condição | Severidade | Candidata bruta e tratamento |
|---|---|---|---|
| [CVE-2026-142547 / GHSA-qfgh-52x5-cx93](https://github.com/FasterXML/jackson-core/security/advisories/GHSA-qfgh-52x5-cx93) | core/hash de nomes JSON; API entrada externa | moderada (mantenedor) | BOM anterior ao fix; aplicabilidade indeterminada; propor patches |
| [CVE-2026-142546 / GHSA-wvjw-39xc-4jxc](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-wvjw-39xc-4jxc) | databind/TokenBuffer, caminho não identificado | moderada (mantenedor) | BOM anterior ao fix; aplicabilidade indeterminada; propor patches |
| GHSA-268j-6pjg-73vh | databind/validação polimórfica, sem configuração identificada | classificação específica ainda não confirmada | BOM anterior ao fix; propor patches |
| CVE-2026-150521 / GHSA-6rrf-47c2-6jh9 | databind/deduction typing, não ativado | moderada (mantenedor) | BOM afetado, propor patches; não aceitar risco |

| [CVE-2026-142548 / GHSA-x6mh-m44j-q5vw](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-x6mh-m44j-q5vw) | legado enableDefaultTyping Jackson2, ausente; removido em 3 | moderada (mantenedor) | fix 2.21.9, também presente em 2.21.10; não habilitar feature |
| [CVE-2026-110879 / GHSA-m8xf-2cr7-77ph](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-m8xf-2cr7-77ph) | validação polimórfica de genéricos, não configurada | crítica (mantenedor) | fix 2.21.8/3.1.8, presentes no BOM bruto; confirmar árvore e não habilitar polimorfismo |
pgJDBC42.7.15 posterior ao fix42.7.12 [CVE-2026-54291](https://jdbc.postgresql.org/changelogs/2026-06-29-42.7.12-release/), alta GHAD, channelBinding=require não configurado. Log4j2.25.6/2.26.1 inclui fix2.25.5/2.26.1 [CVE-2026-49844](https://logging.apache.org/security.html), moderada GHAD, bridge SLF4J/Logback, sem MapMessage.asJson nem Log4j Core. Confirmar runtime/configurações e não desconsiderar avisos novos. npm inalterado (parse5 8.1.1, jsdom31.3.0, minimatch11.0.31 corrigidos anteriormente); nova auditoria futura.

Consulta preliminar OSV: 38 coordenadas projetadas por candidata (Boot, Framework, Security, Data, Tomcat, Jackson2/3, Hibernate, Flyway, JDBC, HikariCP, Log4j/Logback), 38/38 respostas em cada, nenhuma ocorrência reportada. Consulta complementar de 5 coordenadas (Nimbus 10.9.1, Micrometer 1.17.4 e 1.18.1, Jackson core/databind 3.1.10) também retornou cinco respostas sem ocorrências. Não significa zero vulnerabilidades na futura árvore: BOM não é árvore efetiva e Jackson oficial revela lacuna de cobertura. A confirmação exige árvore efetivamente resolvida, plugins, transitivos, produção/dev, GHAD/OSV/mantenedores e Gitleaks. Candidato bruto com risco Jackson indeterminado/afetado por versão não homologável sem tratamento comprovado. Sistema atual segue bloqueado.

## 5. Plano incremental futuro (Gate 8) — não executar

Estimativas horas técnicas focadas, não prazo prometido; filas CI/regressões podem ampliar. Cada etapa exige aprovação específica, evidências e escopo explícito. Recuperação não destrutiva: parar diante de falha, preservar commits/evidência; branch isolada somente após autorização, nunca reset/force/master reescrito, banco real ou merge/deploy sem aprovação. Reverter candidato isolado com novo commit (se autorizado) ou descartar ambiente exclusivamente criado para teste autorizado. CP001/002 intactos; CP003 homologação real.

| Etapa proposta | Objetivo/dependência/arquivos potenciais | Riscos/aceitação/testes | Recuperação/estimativa/aprovação |
|---|---|---|---|
| 1 Preparação | Confirmar baseline e HEAD vigente, revisar versão/support/avisos; snapshot hashes/contratos, estratégia branch isolada e PG17 descartável (config oficial5433, 5432 intocável) | A: não interferir trabalho; inventário, 341 referência, hashes V1/V2, ambiente sem dados reais | Parar se HEAD divergente, recuperar contexto; 1–2h; aprovar versão/alternativa/branch/ambiente |
| 2 Dependências | POM parent4.1.4 proposto, BOM Jackson3.1.10+/2.21.10+ se presente; starter webmvc/flyway e testes; rever 3.5 overrides. Depende1 | A: árvore coerente, zero mistura incompatível, resolve/effective-pom/scan, build/compile; falhas imports conhecidas reportadas, não consolidar regressão | Commit candidato isolado sem publicação até revisão; 2–4h; aprovar alterações POM |
| 3 Código e JSON | Imports mapper/JsonNode/AutoConfigureMockMvc, config/exception handler, perfil de compat JSON se necessário, fixtures REST. Depende2 | A: compile/unit/JSON fixtures, sem alteração semântica, D-011/contratos intactos | Parar se precisar mudar contrato; preservar diff, 4–8h; aprovar abordagem Jackson |
| 4 Segurança | SecurityConfig/AuthService/CurrentUser, matchers PathPattern, JWT Nimbus, CORS/CSRF/BCrypt e 401/403/404 | A: Auth/Me/CurrentUser/ownership verdes, mesmos claims/TTL/token antigo fixture, sem relaxar política; adicionar negativos separados se necessário | Parar diante regressão, nenhum downgrade; 3–6h; aprovar adaptação técnica |
| 5 Persistência | Hibernate7/JPA/Flyway/Hikari/pgJDBC; app.properties apenas ajustes comprovados. V1/V2 intocadas; JSONB/UUID/Instant/enum/constraints/JPQL/transações | A: PG descartável fresh migrate/validate e upgrade snapshot fictício; mesmo checksum/dados semânticos, schema validate/queries verdes | Não repair/alterar schema unilateralmente; bloquear e solicitar decisão se mismatch; 4–8h; autorizar DB isolado |
| 6 Testes/infra | 179+150+12, Maven verify/npm ci/lint/tsc/build, CI backend+front, E2E manual no SHA técnico futuro, ambiente temporário | A: zero falhas/erros/skips inesperados, health UP, frontend unchanged; logs versão/runner e sem deploy | Não publicar regressão; 4–7h; aprovar publicação em branch (sem merge master automático) |
| 7 Auditoria/homologação | tree/list/effective-pom/OSV/GHAD/official/npm dev+prod/Gitleaks, baseline, revisão independente, memória/checkpoints | A: zero alto/crítico aplicável/indeterminado sem tratamento comprovado ou decisão explícita; 341+ separado/CI3/3 | Parar e documentar risco; CP003 só após homologar; 3–5h; aprovação consolidar/merge futura |

Total preliminar 21–40h futuro (não prazo prometido; sem tempos de fila, regressões, upgrades e tarefas fora do escopo). Ponte Jackson2, se necessária, +3–6h e remoção obrigatória antes de homologar ou decisão expressa. 4.2.1 se escolhido, +2–5h estimados pela linha mais nova e APIs adicionais. Recalcular após etapa2; não assumir alterações necessárias.

## 6. Estratégia de testes e critérios objetivos (Gate 9)

| Área | Existentes preservados/adaptação técnica futura exclusivamente | Adicionais propostos (não executados) | Aceitação |
|---|---|---|---|
| boot/migrations | HealthControllerTests (MockMvc import), MigrationAppliedTests/FlywaySchemaValidationTests | schema antes/depois dados fictícios, hashes V1/V2, restart sem DDL | checksums iguais, versão2, Flyway/Hikari health UP |
| auth/segurança | AuthIntegration, MeCurrentUserIntegration, ResourceNotFoundHandler, CurrentUser, UserPersistence; imports apenas | JWT HS256 fixture antigo/novo, expiração/rejeição, CORS permitido/proibido/OPTIONS, trailing slash, paths, 401/403 JSON, sem cookie/log de token | mesmo status/envelope/claims/BCrypt/TTL; exatamente 3 caminhos permitAll (health/register/login), `/api/auth/me` e demais autenticados; CSRF desabilitado exclusivamente por Bearer JWT stateless sem cookie/sessão; CORS allowCredentials=false, origens explícitas sem `*`, métodos/headers preservados |
| persistência | Connection/Execution/NodeExecution/Node/Credential/User/Workflow/WorkflowVersionPersistence, OwnershipQueryIsolation | round-trip 6 campos JSONB, UUID/Instant/enum/constraints/rollback; paging, ordenação e ownership | mesma semântica, sem acesso ou leak de outro usuário, Hibernate validate |
| workflow/versions | WorkflowIntegration/Ownership, WorkflowVersionIntegration/Ownership, GraphUnit/Integration, ValidationServiceUnit/Integration | golden fixtures Page, D-011 config.url DRAFT/INVALID_URL, grafo válido/inválido/limite/malformed, invariância avisos | mesmas expectativas, códigos/ordem/regra; sem mudança de UI |
| frontend | 150 Vitest inalterados, npm ci/lint/build/typecheck Node22 | contrato JSON comparado baseline, token sessionStorage, tratamento 400/401/404/409 e datas/paginação | UI, layout, componentes e contrato intactos; audit dev/prod |
| E2E | 12 specs E2E-01 a 12, expectativas inalteradas | execução sobre SHA técnico candidato PG17 isolado; adicionais separados se necessários | 12/12, health/logs oficiais e FE/BE reais; sem deploy |
| segurança final | Gitleaks staged/history, Maven tree/list/effective-pom, GHAD/OSV/mantenedores/npm | comparação 15.4.9, análise individual novos avisos | sem filtros/supressões; risco residual decidido; revisão real |

Critérios globais: 179 backend+150 front+12 E2E=341, todos mantidos e aprovados, novas contagens separadas; zero redução cobertura/expectativa, comparar contrato byte/semântico nos pontos pertinentes, V1/V2/5433/D-011/D-015/D-016/D-017/requisitos preservados, CI 3/3 mesmo SHA técnico, revisão independente, ausência segredos/downgrade e risco crítico/alto aplicável/indeterminado sem tratamento comprovado ou decisão explícita. Testes planejados, não executados nesta etapa.

## 7. Alternativas, matriz de riscos e recomendação (Gate 10)

| Alternativa | Benefícios/compatibilidade | Desvantagens/riscos | Esforço/suporte/aprovação |
|---|---|---|---|
| A direta para 4.1.4 + Jackson3 em ciclo único | direção oficial, sem módulo legado, arquitetura Java/REST mantida | maior blast radius e causa de regressão difícil de isolar, pisos Jackson | 21–40h, OSS até31/07/27, gratuito, aprovar branch/escopo/gates |
| B incremental + compat somente quando necessário | pequenos grupos rastreáveis, Jackson3 defaults compatíveis se necessário; ponte Jackson2 só se impeditivo e autorizada, testes por grupo | bridge depreciada, Hibernate pode preferir 2 se ambos presentes, custo remoção/tempo; exigir versão segura e prazo | 21–40h +3–6h se bridge; OSS julho/27 ou 4.2.1 dezembro/27; gratuito, aprovar etapas |
| C manter 3.5.16 temporariamente | preserva 341 e evita regressão imediata de migração | OSS encerrado, 9 históricos + suplementares, nova engine expõe cenários; não resolve homologação | 1–3h por revisão (estimado), sem suporte comunitário; só impedimento comprovado e decisão específica |

**Recomendação técnica proposta: B, alvo 4.1.4 + tratamento piso Jackson antes de homologação.** Projeto já usa Jakarta, Lambda DSL e Java21; concentra riscos em JSON/segurança/persistência/testes. Dividir em grupos permite rastrear, parar e preservar trabalho anterior. Preferir Jackson3 nativo e compat defaults apenas se necessário, ponte curta e autorizada. 4.2.1 válida, não automaticamente pior: ~5 meses a mais de OSS, correções/funções recentes, mesmo Hibernate/Tomcat/Jackson, porém Framework7.1/Security7.2/Flyway12.11/Hikari7.1/logging/JUnit mais novos e menor maturidade, exige verificação adicional. Reavaliar 4.2/patch vigente se cronograma, risco ou compatibilidade mudar. Não escolher nem aceitar riscos em nome do proprietário.

| Risco residual | Nível preliminar | Mitigação / interrupção |
|---|---|---|
| Spring não resolvido efetivamente | alto até validar | não implementar/publicar/homologar sem árvore, avisos, 3 workflows/revisão |
| Jackson3.1.9/2.21.9 no BOM | alto pelo downgrade/indeterminação | propor patches alinhados e reauditar; parar se não houver correção compatível |
| Dupla família Jackson/mapper ORM | alto | confirmar presença/seleção, JSONB/contrato, retirar ponte; não habilitar features inseguras |
| Matching JWT/security | alto | testes negativos, claims/TTL/chave mantidos, sem enfraquecer |
| Hibernate7/Flyway12 | alto | checksums/dados fictícios, fresh + upgrade snapshot, validate; sem repair/alterar migration |
| OSS 4.1 até julho/27 | médio-alto | reavaliação mensal e marco maio; avaliar 4.2/patch vigente com aprovação |
| Novos avisos reais/ transitivos não projetados | indeterminado | fontes oficiais+árvore/risco; sem supressão, bloquear alto/crítico aplicável/indeterminado |
| Node/JDK/runner | baixo-médio | JDK21/Maven requisitos, Node22/PG17 CI isolados, sem deploy |

## 8. Retomada, limitações, revisão e publicação (Gates 11–13)

Classificação do estudo proposta: **PLANEJAMENTO CONCLUÍDO COM RESSALVAS**. Avaliação estática não comprova árvore resolvida, regressões ou segurança candidata, e severidade específica do GHSA-268j-6pjg-73vh não foi confirmada (release notes confirmam o patch). Homologação atual permanece bloqueada. Próxima ação: proprietário avalia 4.1.4/B, piso Jackson, ponte temporária e critérios; ou escolhe 4.2.1/A/C. Autorizar explicitamente etapa1 em novo prompt (não executar agora). Não criar branch, implementar, atualizar dependências, executar testes/DB/container, deploy ou iniciar Prompt16. D-017, memória e CP002 apenso; CP001/requisitos preservados, CP003 ausente. Revisão independente real do planejamento antes de commit/push documental exclusivamente autorizado. A autorização de estudo não autoriza migração de código.

### Revisão independente real — Gate 11

Outro responsável da sessão Dot leu o estudo completo, conferiu a base SecurityConfig.java, inventário 56 Java produção/25 testes, fontes oficiais Boot 4.0 última OSS, 4.1.4/4.2.1, Jackson3.1.10 e Tomcat11.0.30, e inspecionou o diff documental. Confirmou após ajustes: três permitAll (health/register/login), /api/auth/me autenticado e anyRequest authenticated, CSRF/CORS preservados, ownership por usuário, matriz, critérios e plano. Parecer: planejamento documental revisado favoravelmente **com ressalvas de avaliação nominal sem árvore real e GHSA-268j-6pjg-73vh sem severidade específica confirmada**. Não é aprovação de implementação, homologação, risco residual ou versão final. Publicação documental autorizada expressamente por Diego em 30/12/2026 às 23:16:57 BRT, após a revisão independente: um único commit dos seis Markdown e push fast-forward exclusivamente em master, condicionado ao HEAD f7212dab63bf93125b1390ea227d0d596e228eef, seguido da CI automática; sem E2E manual, alterações técnicas, nova branch, merge, deploy, CP003 ou Prompt16. Próxima etapa só mediante decisão explícita do proprietário.
