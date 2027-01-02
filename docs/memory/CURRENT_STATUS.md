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
| E2E (Playwright) | 12/12 testes | ✅ Todos passando — execução oficial de 30/12/2026 |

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
- [x] Auditoria de dependências histórica concluída (0 vulns em 14/12/2026; resultado atual abaixo)
- [x] Screenshots E2E versionados em `frontend/e2e/artifacts/`
- [x] E2E como workflow_dispatch manual

> **Atualização (2026-12-24)**: o `git remote` `origin`
> (`https://github.com/diegovieiradv/forjafluxo`) está configurado e a
> branch `master` está sincronizada com `origin/master` no commit
> `a914966`. O repositório foi confirmado **PUBLIC**. A nota acima registra
> o estado histórico anterior à configuração do remote.

## Status histórico de homologação (Prompt 15 em 14/12/2026)

- **Date**: 2026-12-14
- **Backend tests**: 179/179 passando
- **Frontend tests**: 150/150 passando
- **E2E tests**: 12/12 Playwright passando
- **Independent review**: APROVADO COM RESSALVAS
- **npm audit**: 0 vulnerabilidades (after next 16.5.1 upgrade)
- **Status**: HOMOLOGADO com ressalvas

## Decisão de arquitetura relevante

### Divergência URL Frontend/Backend (Prompt 15)

D-011: durante a edição DRAFT, `validateHttpRequestConfig` aceita URL vazia em `config.url` do node HTTP Request; ao validar o grafo, `WorkflowValidationService` rejeita essa string como `INVALID_URL`. `NEXT_PUBLIC_API_URL` é a URL-base da API e não faz parte desta decisão. **Comportamento preservado** — nenhuma alteração funcional.

## Status dos workflows GitHub Actions (após correção — 2026-12-24)

| Workflow | Run | Commit | Data | Status |
|----------|-----|--------|------|--------|
| CI Backend | #2 | `a914966` | 2026-12-24 | ✅ SUCCESS |
| CI Frontend | #2 | `a914966` | 2026-12-24 | ✅ SUCCESS |
| E2E Tests | #1 | `d5ad165` | 2026-12-22 | ❌ FAILURE (executado ANTES da correção) |

- **Correção aplicada** em `a914966`: propriedades `health-*` movidas para o
  bloco `options` do serviço `postgres` em `ci-backend.yml` e `e2e.yml`
  (propriedades top-level inválidas causavam a falha).
- **Pendência histórica (24/12)**: o E2E não havia sido reexecutado após a correção. Resolvida em 30/12/2026 conforme atualização abaixo.

## Transferência de executor (D-015)

- **Data**: 2026-12-28
- **Decisão**: o desenvolvimento passa a utilizar o **Dot** como executor, em
  substituição ao **OpenCode** (decisão do proprietário).
- **Situação**: trabalho legítimo consolidado e publicado antes da
  transferência; checkpoint `docs/checkpoints/002-checkpoint-publicacao-oficial.md`
  registra o ponto exato de retomada.
- **Estado do repositório na transferência**: branch `master` sincronizada com
  `origin/master`, HEAD `a914966`, 29 commits, repositório **PUBLIC**.

## Atualização de 30/12/2026 — Prompt 15.4.8

- Base auditada: `master`, SHA `1b027c6a60ec7cbe13a507de45f00526641c2d0f`, 31 commits, repositório público. D-015 mantida.
- GitHub Actions sobre a mesma base: [Backend 52865870542](https://github.com/diegovieiradv/forjafluxo/actions/runs/52865870542) SUCCESS (179/179), [Frontend 52865870524](https://github.com/diegovieiradv/forjafluxo/actions/runs/52865870524) SUCCESS (150/150; lint, build, typecheck) e [E2E 52875117197](https://github.com/diegovieiradv/forjafluxo/actions/runs/52875117197) SUCCESS (12/12, disparo manual, PostgreSQL 5433 e health UP).
- Gate 1 efetivamente concluído; Gate 2 sem falhas, correções desnecessárias. 341 testes comprovados. Não foi alterado código funcional.
- Gate 3 bloqueia a homologação definitiva: 30 avisos Maven únicos (10 críticos, 9 altos, 11 moderados; 105 dependências resolvidas, 31 pares artefato/aviso), sem confirmação de explorabilidade; frontend 3 ocorrências de desenvolvimento, zero de produção. Gitleaks sem achados. Ver avaliação e referências na [memória canônica](PROJECT_MEMORY.md#prompt-1548--homologação-técnica-e-segurança-30122026-brt).
- Revisão das futuras correções de segurança e validação final pendentes; checkpoint 003 não criado. **HOMOLOGAÇÃO BLOQUEADA.** Próxima decisão: estratégia autorizada de segurança e nova validação dos três workflows. Progresso funcional inalterado (15/26; 57,69%). Prompt 16 continua bloqueado.


## Atualização de 30/12/2026 — Prompt 15.4.9

Base oficial `a87c00739fd6659cdd69309f48901ffd678fb0a7` (32 commits). D-016: opção B aprovada; quatro grupos Java e dois de desenvolvimento frontend corrigidos sem alterar implementação, arquitetura, testes, migrations, contratos, autenticação/armazenamento de tokens ou workflows. Commits técnicos [`39df818e769fdb3a5f94f1b7aec128633347e443`](https://github.com/diegovieiradv/forjafluxo/commit/39df818e769fdb3a5f94f1b7aec128633347e443) e [`0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1`](https://github.com/diegovieiradv/forjafluxo/commit/0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1), publicados fast-forward em master. SHA técnico `0a55ed53ac0c2d2bf5dd18d7ad7b3dc0c4ef47f1` (34 commits).

- [CI Backend 52879805584](https://github.com/diegovieiradv/forjafluxo/actions/runs/52879805584), job 163705467961: SUCCESS 179/179, 0 falhas/erros/skips, PostgreSQL 17.12, 5433.
- [CI Frontend 52879805571](https://github.com/diegovieiradv/forjafluxo/actions/runs/52879805571), job 163705468101: SUCCESS 150/150, lint/build/typecheck e 0 vulnerabilidades no npm ci; Node v22.24.0, atende jsdom.
- [E2E Tests 52879810580](https://github.com/diegovieiradv/forjafluxo/actions/runs/52879810580), job 163705489444: SUCCESS, `workflow_dispatch`, PostgreSQL 17.12, health UP real, frontend npm 0, build e 12/12 Playwright Chromium em 31,0 s.

341 testes oficiais aprovados sobre a mesma revisão técnica. Não confundir validação funcional com homologação definitiva. Maven/OSV: 105 artefatos, 31→10 pares, 30→9 avisos únicos (21 corrigidos históricos, 4 críticos/2 altos/3 moderados por GHAD remanescentes Spring). npm: 3 dev→0 e produção 0→0. Nenhum segredo encontrado no histórico/staged, sem supressão de alertas. Spring Boot 3.5.16, Framework 6.2.19 e Security 6.5.11 mantidos; sem migração major ou suporte pago. Matriz classifica os nove por condições ausentes no estado atual, mas a linha OSS encerrada e avisos oficiais suplementares mantêm risco residual; nova avaliação e decisão necessária do proprietário. **HOMOLOGAÇÃO BLOQUEADA**. Não criar CP003, não iniciar Prompt 16, não deploy. Progresso funcional inalterado: 15/26 (57,69%).
[Inventário e matriz de aplicabilidade individual](SECURITY_AUDIT_15_4_9.md). Os resultados do Prompt 15.4.8 acima constituem referência histórica. Próximo passo: proprietário avalia risco e estratégia gratuita para família Spring; não avançar automaticamente.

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
