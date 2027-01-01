# Correção isolada de segurança pgJDBC — Prompt 15.4.12 / D-019

01/01/2027 BRT. Etapa 2.1 autorizada, estratégia incremental B preservada. Base branch migration/spring-boot-4 6894901175c9d5f7c1808b7cc02c391344cd2aef (37 commits); master protegida afc63e5fb8f42e6365de439374a1645d6af50833 (36 commits), ambas sincronizadas, checkout isolado limpo inicialmente. README, docs arquitetural/técnica, requisitos/roadmap/regras, memória, auditorias, CP001/002, POM, infraestrutura, migrations e workflows recuperados. D-019 opção A e complemento específico do proprietário (autorizar exclusivamente checker-qual runtime natural e continuar). Não constitui aprovação da migração Spring, Jackson, próxima etapa, Prompt16 ou homologação definitiva.

## Gates 3–4: auditoria e alteração controlada

[Download oficial](https://jdbc.postgresql.org/download/) confirma 42.7.15 Java8+ e PostgreSQL9.1+ testado; Java21/PG17 compatíveis. [Release 42.7.14](https://jdbc.postgresql.org/changelogs/2026-10-07-42.7.14-release/) (07/10/2026) corrige dois CVEs; [42.7.15](https://jdbc.postgresql.org/changelogs/2026-11-23-42.7.15-release/) (23/11/2026) corrige 14 avisos (8 CVEs, 6 GHSA sem CVE). [Advisories mantenedor](https://github.com/pgjdbc/pgjdbc/security/advisories), [Maven Central POM 42.7.15](https://repo.maven.apache.org/maven2/org/postgresql/postgresql/42.7.15/postgresql-42.7.15.pom) HTTP200, [OSV](https://osv.dev/) consulta da versão 42.7.15 sem achados; nenhuma publicação posterior aplicável encontrada na consulta. Driver gratuito BSD-2-Clause. Compatibilidade Hibernate/JPA/Flyway/Hikari comprovada posteriormente por testes reais.

Matriz individual, severidades publicadas pelo mantenedor/GHSA (6 altas, 5 moderadas, 5 baixas, 0 críticas), 16 avisos únicos, CVE e GHSA equivalentes não duplicados. A coluna de condição é descrição geral defensiva, sem procedimento de exploração; exposição indireta ORM/JDBC permanece indeterminada quando pertinente. Todos abrangem 42.7.12 e a correção por versão foi comprovada mediante árvore efetiva 42.7.15, JAR empacotado, fontes oficiais e regressão 341/341, não reprodução experimental. Nenhuma exploração realizada. Risco de versões antigas corrigido por versão; risco de configuração futura, outras vulnerabilidades e suporte permanece sujeito a auditoria.

| Aviso / fonte oficial | Severidade | Faixa afetada GHSA / fix | Condição geral, aplicabilidade anterior e risco residual |
|---|---|---|---|
| [CVE-2026-107314 / GHSA-rhp9-mr79-r74h](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-rhp9-mr79-r74h) | moderada | 42.7.11–42.7.13 / 42.7.14 | configuração requireAuth específica, não encontrada; revisar produção |
| [CVE-2026-107315 / GHSA-f64h-wr5q-3qf3](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-f64h-wr5q-3qf3) | moderada | 42.7.4–42.7.13 / 42.7.14 | streaming com comprimento inconsistente; ByteStreamWriter direto ausente; uso indireto indeterminado |
| [CVE-2026-134841 / GHSA-4743-5rfh-f7mp](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-4743-5rfh-f7mp) | alta | até 42.7.14 / 42.7.15 | parsing de SQL e entrada externa; exposição indireta via ORM indeterminada |
| [CVE-2026-134842 / GHSA-6rxc-3r4p-gpff](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-6rxc-3r4p-gpff) | alta | até 42.7.14 / 42.7.15 | simple query mode/config de strings; não observada configuração específica |
| [CVE-2026-134843 / GHSA-cww3-qmc2-mjmr](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-cww3-qmc2-mjmr) | alta | até 42.7.14 / 42.7.15 | falhas em operação de bind/stream e conexão reutilizada; indireto indeterminado |
| [CVE-2026-134844 / GHSA-j75g-99q3-vr5c](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-j75g-99q3-vr5c) | alta | até 42.7.14 / 42.7.15 | metadados/catálogo e schema não confiável; ORM usa metadados, ambiente futuro indeterminado |
| [CVE-2026-134845 / GHSA-3mrw-838h-x9j9](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-3mrw-838h-x9j9) | alta | até 42.7.14 / 42.7.15 | opções TLS/service/DataSource específicas; produção indeterminada |
| [CVE-2026-134846 / GHSA-hcjc-54fp-2p42](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-hcjc-54fp-2p42) | moderada | até 42.7.14 / 42.7.15 | conexão GSS e peer não confiável; GSS não configurado |
| [CVE-2026-134847 / GHSA-cjcw-9r77-4gwm](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-cjcw-9r77-4gwm) | moderada | até 42.7.14 / 42.7.15 | representação BigDecimal fora de faixa; exposição numérica indireta indeterminada |
| [CVE-2026-134848 / GHSA-36wf-f6m2-v42m](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-36wf-f6m2-v42m) | alta | até 42.7.14 / 42.7.15 | parâmetros de conexão sob controle externo; configuração dinâmica não encontrada |
| [GHSA-79c7-9m5j-vqqv](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-79c7-9m5j-vqqv) | baixa | até 42.7.14 / 42.7.15 | resposta de servidor/peer não confiável; produção indeterminada |
| [GHSA-fxh3-3646-629r](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-fxh3-3646-629r) | baixa | até 42.7.14 / 42.7.15 | host DataSource fornecido externamente; não observado |
| [GHSA-52f2-8qjr-7mw4](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-52f2-8qjr-7mw4) | baixa | até 42.7.14 / 42.7.15 | peer malicioso negociando SASL/SCRAM; ambiente futuro indeterminado |
| [GHSA-fpmr-jv7c-hwff](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-fpmr-jv7c-hwff) | baixa | até 42.7.14 / 42.7.15 | conexão SSL direta, não configurada |
| [GHSA-5hpm-qxj5-h4ww](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-5hpm-qxj5-h4ww) | moderada | até 42.7.14 / 42.7.15 | metadados de servidor não confiável; indireto indeterminado |
| [GHSA-8f43-r57c-hghq](https://github.com/pgjdbc/pgjdbc/security/advisories/GHSA-8f43-r57c-hghq) | baixa | até 42.7.14 / 42.7.15 | XML JDBC via SAXSource específico; não observado |

Faixas GHSA abrangentes; changelog detalha inícios de condições: GSS 42.2.15, BigDecimal 42.3.0, SCRAM 42.7.11, SSL direto 42.7.4, rótulos 42.3.1, SAX 42.2.13; condições TLS desde 9.4.1208/42.3.2/42.2.6. Correção real por versão, não teste de exploração. Reavaliar configuração em produção.

Única edição técnica: backend/pom.xml propriedade postgresql.version 42.7.12 → 42.7.15. POM oficial [42.7.12](https://repo.maven.apache.org/maven2/org/postgresql/postgresql/42.7.12/postgresql-42.7.12.pom) não declara dependências; 42.7.15 declara checker-qual 3.55.1 runtime obrigatório e waffle-jna 1.9.1 runtime opcional (não resolvido). O delta inesperado de checker-qual interrompeu Gate4 antes dos testes; proprietário aprovou opção A exclusivamente para transitivo natural, sem declaração manual. [POM checker-qual](https://repo.maven.apache.org/maven2/org/checkerframework/checker-qual/3.55.1/checker-qual-3.55.1.pom): licença MIT, biblioteca de anotações, nenhum transitivo, OSV sem achados. Nenhuma exclusão ou alteração adicional.

Maven help:effective-pom, dependency:tree e dependency:list antes/depois e revalidação após autorização exit0. Effective POM textual idêntico normalizando somente a versão pgJDBC. Árvore 105→106 artefatos, 68 compile, 11→12 runtime, 26 test. Únicos deltas: org.postgresql:postgresql:42.7.12:compile removido, 42.7.15:compile e org.checkerframework:checker-qual:3.55.1:runtime adicionados. JAR contém BOOT-INF/lib/postgresql-42.7.15.jar (1223422 bytes) e checker-qual-3.55.1.jar (241885 bytes), sem driver antigo. Spring Boot3.5.16, Framework6.2.19, Security6.5.11, Jackson2.21.10, Tomcat10.1.63, Hibernate6.6.53.Final, Flyway11.7.2, HikariCP e Log4j2.25.5 preservados.

## Gates 5–7: ambiente e regressão

Checkout temporário Windows, Java21.0.7/Maven3.9.12, Node22.23.1/npm12.2.3, Docker28.4, PG17.11; Playwright1.66, Chromium1259. PG exclusivo rotulado 15.4.12, bind 127.0.0.1:55432, volume anônimo próprio e credenciais fictícias; 5432/5433 preservadas, 55432/8080/3000 checadas livres. Frontend extraído via git archive do SHA inicial, árvore frontend idêntica à candidata; screenshots nunca tocadas no checkout documental. Backend JAR candidato em loopback8080, Next temporário porta3000 padrão, health service flowforge/status UP.

| Verificação | Resultado novo |
|---|---|
| mvn -B verify | 179/179, zero falhas/erros/skips, BUILD SUCCESS 36,066 s |
| Hikari/PG/Flyway | conexão PG17.11 real, V1/V2 aplicadas e validadas; checksums V1 -1356373772, V2 1559687191, ambas success |
| npm ci | exit0, zero vulnerabilidades; advertência ESLint9.39.5 fora de suporte |
| npm run lint | exit0 |
| npm test | 150/150 em 8 arquivos, 3,94 s, exit0 |
| npm run build | exit0 |
| npx tsc --noEmit | exit0 |
| npm audit / npm audit --omit=dev | exit0 ambas, zero todas severidades |
| npx playwright test | 12/12 em 36,3 s, exit0, 15 screenshots em cópia temporária |

**341/341 novos testes locais**, sem reaproveitar histórico. Testes existentes de persistência, integridade, transações, JSONB, grafo, CRUD, versões, paginação, ownership, auth e validação preservados. D-011 config.url DRAFT/INVALID_URL preservada. Nenhuma alteração Java, frontend, testes, migrations, contratos, workflow, configuração global ou banco real. Logs locais forja-15412-before/after-effective-pom/tree/list, verify, ci, lint, test, build, typecheck, audit, auditprod, chromium, app, e2e e osv.json. Não afirmar exploração de vulnerabilidades; testes verificam regressão funcional. Futuro avaliar condições TLS, schema não confiável e cenários específicos do driver somente com autorização e dados fictícios.

## Gate 8 — auditoria posterior

OSV 106/106 respostas, 10 pares/9 GHSA únicos Spring históricos (4 críticos, 2 altos, 3 moderados GHAD), mesma matriz 15.4.9/15.4.10/15.4.11: GHSA-qrf8-rpgm-gx6r, 53cv-4frm-9p27, 549f-4rpc-3rw9, 96vf-qc2m-7q49, cqhh-73qg-8434, j9f9-w8pj-32f8, pc63-qcmh-9cmg, jvvm-h938-83p5 e vj7f-9q44-g5xv (2 artefatos). Nenhum achado para pgJDBC atualizado ou checker-qual; ausência OSV não é ausência de vulnerabilidade. Os 16 avisos oficiais pgJDBC corrigidos por versão e regressão; avisos oficiais suplementares Spring, Jackson, Tomcat anteriormente registrados seguem separados dos scanners. Spring3.5 sem suporte comunitário; candidato bruto Jackson3.1.9/2.21.9 exige pisos propostos, migração não autorizada. Gitleaks histórico 36 commits examinados (Git 37 commits na base), 1,55MB, exit0 no leaks. npm0/0. Sem aceitar risco residual. Homologação definitiva permanece bloqueada.

## Gates 9–14 — revisão, memória, publicação e limpeza

Revisão independente realizada pelo revisor da sessão Dot: inspecionou diff POM, before/after dependency:list (105→106, apenas driver e checker-qual autorizado), effective POM normalizado, master/HEAD, logs 179/0/0/0, 150/8, E2E12/12 36,3 s, npm audits0/0, resumo OSV 10 pares (não declarou validação independente das 106 respostas brutas), fonte oficial pgJDBC/Checker, D019 e preservação CP001/requisitos. Parecer favorável condicionado a staged checks/Gitleaks e CI. Commit técnico 266bab999543204155be7f4161353e6974be6858, 38 commits, somente backend/pom.xml +1/-1, staged Gitleaks 57 bytes sem leaks; push fast-forward apenas migration/spring-boot-4.

| Workflow (mesmo SHA técnico, branch migration/spring-boot-4) | Resultado |
|---|---|
| [Backend 53211290552](https://github.com/diegovieiradv/forjafluxo/actions/runs/53211290552), job 164780514221 | SUCCESS 179/179, zero falhas/erros/skips, BUILD SUCCESS |
| [Frontend 53211290569](https://github.com/diegovieiradv/forjafluxo/actions/runs/53211290569), job 164780514401 | SUCCESS 150/150 em 8 arquivos, lint/build/typecheck, npm ci 0 vulnerabilidades |
| [E2E 53211313537](https://github.com/diegovieiradv/forjafluxo/actions/runs/53211313537), job 164780596147 | SUCCESS workflow_dispatch, 12/12 em 31,4 s, PG17.12 no runner isolado porta5433, Flyway V1/V2 e health UP |

341/341 testes oficiais no SHA técnico, distintos dos 341/341 locais. Runner demorou 6m53s, especialmente na instalação Playwright, sem falha. Avisos de descontinuação Actions Node20 (checkout/setup-java/setup-node v4 forçados Node24) e setup-java v4 registrados como pendência de manutenção, sem alterações de workflow. Não disparar E2E novo para commit documental; verificar CI automática e equivalência técnica entre SHAs.

Recursos descartáveis identificados e limpos: container forjafluxo-baseline-15412-20270101 ID 7f5ef19b8a98479fe4aa287694326b8f3fd5a569dba222d4cca3aa065ef86344, volume fc58584e5881add51d0ef37c7bbc3e183ce11c86b624645b00466b6f33a455e5, label exclusiva, ambos ausentes após stop; launcher Java encerrado, portas 55432/8080/3000 livres; 5432/5433 PIDs 2088/27208/17276 preservados, demais containers legítimos intactos. Cópia frontend+ZIP descartáveis removidos, 15 screenshots ficaram somente nessa cópia; logs preservados. Nenhuma sincronização da cópia original do proprietário.

Classificação: ETAPA 2.1 CONCLUÍDA COM RESSALVAS (correção pontual validada, riscos Spring e manutenção de ferramentas/workflows pendentes; homologação definitiva bloqueada). Documentação preparada exclusivamente para publicação autorizada na branch isolada; HEAD documental e CI automática serão confirmados no relatório final após push. Preservar CP001 e requisitos, CP002 apenso, CP003 não criado. Master, histórico e progresso 15/26 (57,69%) preservados; sem merge/deploy, próxima etapa ou Prompt16. Próxima autorização específica após auditoria do proprietário.
