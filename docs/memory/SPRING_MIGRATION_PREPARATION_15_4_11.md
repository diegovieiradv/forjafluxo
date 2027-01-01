# Preparação controlada da migração Spring — Prompt 15.4.11 / D-018

Data: 01/01/2027 (BRT). Registro documental de preparação, não autorização de implementação. Progresso funcional 15/26 (57,69%); homologação definitiva e Prompt 16 bloqueados.

## Gates 1–3 — contexto, isolamento e decisão

Base oficial master afc63e5fb8f42e6365de439374a1645d6af50833, 36 commits, remoto público diegovieiradv/forjafluxo. Checkout isolado limpo e sincronizado antes da preparação; master e referência remota idênticas. Branch migration/spring-boot-4 inexistente inicialmente no remoto e na cópia de trabalho; criada localmente exatamente do SHA. Ambiente cloud inicialmente sem Maven/Docker/psql e autenticação gh; nenhuma publicação pela cloud, nenhuma execução de teste nela. Windows voltou disponível: checkout temporário anterior isolado, master e origin/master iguais ao SHA, branch local criada da mesma base. A cópia original do proprietário não foi usada, sincronizada ou alterada. Contexto recuperado de README, docs/api, docs/frontend, docs/memory, checkpoints 001/002, POM, workflows e infraestrutura; requisitos/roadmap e regras existentes preservados, sem inventar conteúdo de Prompt Mestre externo. D-018 formaliza a opção A exclusivamente preparatória; estratégia B incremental, D-016/D-017 permanecem, sem alterar decisões, código ou dependências. D-011 permanece relativa a config.url do node HTTP Request.

## Gate 4 — versões candidatas revalidadas

Fontes verificadas em 01/01/2027: [API oficial de gerações](https://api.spring.io/projects/spring-boot/generations), [requisitos 4.1](https://docs.spring.io/spring-boot/4.1/system-requirements.html), [requisitos 4.2](https://docs.spring.io/spring-boot/system-requirements.html), [BOM 4.1](https://docs.spring.io/spring-boot/4.1/appendix/dependency-versions/coordinates.html), [BOM 4.2](https://docs.spring.io/spring-boot/appendix/dependency-versions/coordinates.html). 4.0.11 último OSS com EOL 31/12/2026; 3.5.16 último OSS, EOL 30/06/2026. 4.1.4 permanece estável, OSS até 31/07/2027 (cerca de 7 meses), 4.2.1 estável até 31/12/2027 (cerca de 12 meses); 4.1.5/4.2.2 apenas snapshots, não selecionar. Ambas Java17–27, Maven >=3.6.3, Tomcat11/Servlet6.1; Java21/Maven3.9.12 atendem. Releases de 17/12: [4.1.4](https://spring.io/blog/2026/12/17/spring-boot-4-1-4-available-now/), [4.2.1](https://spring.io/blog/2026/12/17/spring-boot-4-2-1-available-now/) corrigem CVE-2026-59463/64/65/66.

| Família | 4.1.4 | 4.2.1 |
|---|---|---|
| Framework | 7.0.12 | 7.1.1 |
| Security | 7.1.4 | 7.2.1 |
| Jackson2 / 3 | 2.21.9 / 3.1.9 | 2.21.9 / 3.1.9 |
| Hibernate | 7.4.18.Final | 7.4.18.Final |
| Tomcat | 11.0.30 | 11.0.30 |
| Flyway | 12.4.0 | 12.11.0 |
| pgJDBC | 42.7.15 | 42.7.15 |
| Log4j | 2.25.6 | 2.26.1 |
| Hikari | 7.0.2 | 7.1.0 |

Pisos Jackson: 2.21.10 (quando a família 2 for necessária) e 3.1.10, pois BOMs brutos anteriores aos fixes CVE-2026-142547/142546/150521 (moderadas) e GHSA-268j-6pjg-73vh (severidade específica não confirmada). [Core](https://github.com/FasterXML/jackson-core/security/advisories/GHSA-qfgh-52x5-cx93), [databind](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-wvjw-39xc-4jxc), [databind 150521](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-6rrf-47c2-6jh9), [release Jackson 3.1.10](https://github.com/FasterXML/jackson/wiki/Jackson-Release-3.1.10). Tomcat11.0.30 continua último patch listado em [Apache](https://tomcat.apache.org/security-11.html). [Log4j](https://logging.apache.org/security.html), [Hibernate](https://hibernate.org/orm/releases/7.4/). Versões são nominais do BOM, não árvore efetivamente resolvida nem homologação. Recomendação ainda 4.1.4 via estratégia incremental B por menor mudança; 4.2.1 alternativa válida, janela OSS 5 meses maior; reavaliar mensalmente e antes de julho, sem decisão automática. Jackson3 nativo e ponte 2 depreciada somente se impeditivo comprovado e autorizado; sem relaxar configuração, validar JSONB e contratos. Não instalar candidata ou editar POM nesta etapa.

## Gates 5–6 — ambiente e baseline novo

Windows: Git 2.48.1.windows.1, Oracle Java 21.0.7, Maven 3.9.12, Node 22.23.1, npm 12.2.3, Docker 28.4.0, Gitleaks 8.30.1, Playwright 1.66.0 e Chromium 1259 (Chrome for Testing 160.0.8195.19) baixado pelo Playwright para diretório isolado. PG17.11 em container descartável exclusivo com label forjafluxo.audit=15.4.11, exposto somente a 127.0.0.1:55432; 5432 e 5433 estavam ocupadas pelos recursos legítimos e foram preservadas. Portas 55432/8080/3000 verificadas livres antes da execução. Banco novo fictício, JWT efêmero, sem dados reais. Docker health via pg_isready; JPA/Hikari e Flyway aplicaram V1/V2 e validaram schema; backend em loopback 8080. Frontend extraído do SHA via git archive HEAD frontend, cópia temporária separada; screenshots de teste não alteraram arquivos rastreados. Playwright gerenciou frontend temporário porta 3000 (bind padrão do Next, acesso de teste local, finalizado ao término). Nenhuma configuração versionada ou global foi editada.

Resultados reais novos, 01/01/2027:

| Verificação | Comando | Resultado |
|---|---|---|
| Dependências Maven | mvn -B dependency:list | exit 0; 105 artefatos (68 compile, 11 runtime, 26 test) |
| Backend | mvn -B verify | exit 0, BUILD SUCCESS, 179 testes, 0 falhas/erros/ignorados, 34,075 s |
| Frontend | npm ci | exit 0; 0 vulnerabilidades; advertência de fim de suporte ESLint9.39.5, sem atualização |
| Lint | npm run lint | exit 0 |
| Vitest | npm test | exit 0; 8 arquivos 150 testes, 3,68 s |
| Build | npm run build | exit 0 |
| TypeScript | npx tsc --noEmit | exit 0 |
| Auditorias npm | npm audit --json; npm audit --omit=dev --json | exit 0 ambas, 0 em todas severidades |
| Chromium | npx playwright install chromium; npx playwright --version | exit 0; Playwright 1.66.0 |
| Health | curl HTTP local /api/health | service flowforge, status UP |
| E2E | npx playwright test | exit 0; 12/12 em 37,5 s, 15 screenshots em cópia separada |

Total novo 341/341 aprovações, distinto do histórico. Primeira tentativa de iniciar E2E não chegou aos testes por timeout do cliente PowerShell Invoke-RestMethod embora curl tenha comprovado UP. Encerrado somente processo do JAR identificado e retomado com curl; suíte inteira executada, sem modificar código ou teste. Evidências preservadas em logs de execução temporários forja-15411-deps.txt, verify.log, ci.log, lint.log, test.log, build.log, typecheck.log, audit.log, auditprod.log, chromium.log, app2.log e e2e.log. Container e volume anônimo próprios removidos, processo backend/Next encerrados e portas 55432/8080/3000 livres ao final; 5432/5433 e seus PIDs iniciais mantidos, containers legítimos intactos. Cópia frontend descartável e ZIP removidos, logs preservados; checkout documental mantido para revisão.

## Gate 7 — baseline de segurança e riscos residuais

Árvore Maven efetivamente resolvida: Spring Boot3.5.16, Framework6.2.19, Security6.5.11, Jackson2.21.10, Tomcat10.1.63, pgJDBC42.7.12, Log4j2.25.5, Hibernate6.6.53.Final, Flyway11.7.2. OSV querybatch 105/105 respostas, 10 pares e 9 GHSA únicos (todos compile), exatamente mesmos avisos históricos Spring D-016/15.4.9 (4 críticos, 2 altos, 3 moderados por GHAD). IDs: GHSA-qrf8-rpgm-gx6r, GHSA-53cv-4frm-9p27, GHSA-549f-4rpc-3rw9, GHSA-96vf-qc2m-7q49, GHSA-cqhh-73qg-8434, GHSA-j9f9-w8pj-32f8, GHSA-pc63-qcmh-9cmg, GHSA-jvvm-h938-83p5, GHSA-vj7f-9q44-g5xv (dois artefatos). Sem novo aviso no OSV, sem alegar cobertura completa. Gitleaks histórico exit 0, 35 commits examinados conforme saída do scanner (histórico Git tem 36 commits; não afirmar 36 examinados), 1,53 MB, sem leaks. npm produção/desenvolvimento 0/0; correções anteriores mantidas. Ver matriz histórica e condições na [auditoria 15.4.9](SECURITY_AUDIT_15_4_9.md) e [estudo 15.4.10](SPRING_MIGRATION_STUDY_15_4_10.md). As 21 correções históricas comprovadas e os 45 avisos Spring/18 Tomcat/6 Jackson estudados continuam registrados, não se confunde ausência de resultado OSV com ausência de risco. SecurityConfig preserva exatamente health/register/login permitAll, me e demais autenticados, JWT HS256 stateless/BCrypt, CSRF desabilitado exclusivamente pela API Bearer sem cookie/sessão, CORS explícito sem wildcard e sem credentials, ownership por usuário. Inspeção grep não encontrou mecanismos específicos dos nove avisos; não constitui prova de explorabilidade ou garantia em produção.

Suplemento novo nesta preparação, mesmo quando as publicações são anteriores: [pgJDBC 42.7.14](https://jdbc.postgresql.org/changelogs/2026-10-07-42.7.14-release/) (07/10/2026) e [42.7.15](https://jdbc.postgresql.org/changelogs/2026-11-23-42.7.15-release/) (23/11/2026) confirmam riscos em 42.7.12. Os 16 avisos distintos abaixo ficam separados dos 9 OSV: não são novos pares do agregador. Mantenedor confirma patches gratuitos; severidades individuais não consolidadas nesta execução, não inventar. Sem exploração ou teste de vulnerabilidade. Ausência de uso específico explícito no código não elimina exposição indireta via ORM/JDBC nem risco de configuração de produção futura.

| Aviso | Estado atual e aplicabilidade | Correção prevista, não instalada |
|---|---|---|
| CVE-2026-107314 | afetado por versão; requireAuth específico não observado | 42.7.14+ |
| CVE-2026-107315 | afetado por versão; uso ByteStreamWriter não observado | 42.7.14+ |
| CVE-2026-134841 | afetado por versão; parser SQL, exposição indireta indeterminada | 42.7.15 |
| CVE-2026-134842 | afetado; configuração simple mode específica não encontrada | 42.7.15 |
| CVE-2026-134843 | afetado; stream JDBC direto não observado, indireto indeterminado | 42.7.15 |
| CVE-2026-134844 | afetado; metadados/tipos ORM, produção indeterminada | 42.7.15 |
| CVE-2026-134845 | afetado; TLS/service config de produção indeterminada | 42.7.15 |
| CVE-2026-134846 | afetado; GSS encryption não configurado | 42.7.15 |
| CVE-2026-134847 | afetado; representação numérica indireta indeterminada | 42.7.15 |
| CVE-2026-134848 | afetado; configuração de conexão dinâmica não observada | 42.7.15 |
| GHSA-79c7-9m5j-vqqv | afetado; resposta/metadata do servidor, ambiente futuro indeterminado | 42.7.15 |
| GHSA-fxh3-3646-629r | afetado; configuração DataSource direta não observada | 42.7.15 |
| GHSA-52f2-8qjr-7mw4 | afetado; autenticação do servidor, risco ambiente indeterminado | 42.7.15 |
| GHSA-fpmr-jv7c-hwff | afetado; SSL direto não configurado | 42.7.15 |
| GHSA-5hpm-qxj5-h4ww | afetado; metadata/servidor, risco indireto indeterminado | 42.7.15 |
| GHSA-8f43-r57c-hghq | afetado; XML JDBC explícito não observado | 42.7.15 |

Ambos BOMs candidatos incluem 42.7.15, correção nominal prevista, não comprovada no projeto. Não modificar dependências nesta etapa. Manter monitoramento OSS, avisos oficiais suplementares Spring/Jackson/Tomcat/pgJDBC, risco residual e revisão antes de homologação. Sem aceitar risco em nome do proprietário. Candidato bruto Jackson anterior ao piso continua impedimento de segurança; migração não autorizada.

## Gate 8 — recuperação não destrutiva e critérios de interrupção

Referência intocável master afc63e5fb8f42e6365de439374a1645d6af50833, branch migration/spring-boot-4 contém somente documentação até autorização. Próximos marcos proposta 15.4.10: 2 dependências em pequenos grupos; 3 JSON/Jackson e compatibilidade de imports; 4 segurança; 5 persistência/Flyway; 6 testes/CI; 7 auditoria/homologação. Cada etapa precisa de autorização específica, diff restrito, revisão e evidências baseline/candidato. Preservar commits, contratos REST, D-011, testes, regras, migrations V1/V2 checadas, autenticação e arquitetura. Interromper se HEAD divergir, dependência gratuita indisponível, regressão, falha, redução de teste/cobertura, necessidade de mudar contrato, aviso alto/crítico aplicável/indeterminado sem tratamento comprovado ou perda de contexto. Guardar SHA, logs, causa e escopo pendente; retomar do último marco aprovado e HEAD conferido. Reversão futura apenas via novo commit autorizado, nunca reset destrutivo, force push, reescrita, merge ou deploy. Infra sempre banco/volume/porta exclusivos, nunca bancos reais. Critério final 341+ testes, 3 workflows mesmo SHA técnico, árvore real, auditoria independente e decisão explícita de riscos. Nenhum avanço automático. Versão definitiva e Etapa 2 aguardam nova autorização.

## Gate 9–11 — revisão, memória e publicação

Revisão independente efetivamente realizada pelo responsável revisor da sessão Dot: D-018, apêndices, relatório, HEAD/master de referência e ausência de diff técnico conferidos; logs Maven 179/0/0/0, Vitest 150/8, E2E 12/12 em 37,5 s e npm audits 0/0 conferidos, bem como fontes oficiais Spring e pgJDBC. Parecer favorável à preparação/documentação, com ressalva explícita: sandbox do revisor não permitiu docker ps, portanto cleanup conferido pelas evidências do executor, não inspeção independente direta do Docker. Nenhuma aprovação de migração ou homologação. Publicação documental autorizada pelo Prompt 15.4.11 e ainda não executada no momento deste registro. CP001 preservado, CP002 complementado apenas na branch isolada, CP003 não criado. Nenhuma alteração técnica permitida. Antes de publicar: revisão real, diff/staged, diff check, Gitleaks, prova de blobs fora dos documentos idênticos; push sem force somente branch de preparação, master permanece referência. Progresso funcional 15/26 (57,69%). Classificação provisória: PREPARAÇÃO CONCLUÍDA COM RESSALVAS (risco residual, futura árvore ainda não resolvida). Sem homologação definitiva ou autorização Etapa2/Prompt16.
