# Migração inicial das dependências Spring — Prompt 15.4.13 / D-020

## Gates 1–3: retomada, autorização e revalidação
Versão integral substituiu anterior incompleta de 468 linhas, que terminou no Gate9; foram realizadas somente leituras e consultas oficiais, nenhuma edição anterior. Base migration/spring-boot-4 90b8f0e7386457d05e0d4b74a676186a53d41d24 (39 commits) e master afc63e5fb8f42e6365de439374a1645d6af50833 (36), locais/remotos sincronizados 0/0, checkout temporário limpo antes da etapa. Contexto README, docs arquitetural/técnica, memória, requisitos, decisões, segurança, CP001/002, POM, código relevante, testes e workflows recuperado. D-020 autorização A registrada sem afirmar implementação. Progresso 15/26 (57,69%), homologação bloqueada, Prompt16 não autorizado.

API [Spring gerações](https://api.spring.io/projects/spring-boot/generations) confirma 4.1.4 estável OSS até 31/07/2027 (cerca de 7 meses) e 4.2.1 estável até 31/12/2027 (cerca de 12 meses); 4.1.5/4.2.2 apenas snapshots e 4.0.11 OSS expirado 31/12/2026. [Requisitos 4.1](https://docs.spring.io/spring-boot/4.1/system-requirements.html): Java17–27, Maven >=3.6.3, Framework 7.0.12+, Tomcat11 Servlet6.1, Java21 compatível. [BOM 4.1.4](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.1.4/spring-boot-dependencies-4.1.4.pom), [BOM 4.2.1](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.2.1/spring-boot-dependencies-4.2.1.pom) HTTP200, [coordenadas](https://docs.spring.io/spring-boot/4.1/appendix/dependency-versions/coordinates.html), [propriedades](https://docs.spring.io/spring-boot/4.1/appendix/dependency-versions/properties.html), [guia migração 4.0](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide), [build systems](https://docs.spring.io/spring-boot/4.1/reference/using/build-systems.html). Candidata 4.1.4 preservada por menor salto, 4.2.1 alternativa de suporte maior, não selecionar unilateralmente. Framework7.0.12/7.1.1, Security7.1.4/7.2.1, Data2026.0.4/2026.1.1, Hibernate7.4.18.Final ambas, Tomcat11.0.30 ambas, Jackson3.1.9/2.21.9 ambas, Flyway12.4.0/12.11.0, pgJDBC42.7.15 ambas, Log4j2.25.6/2.26.1, Hikari7.0.2/7.1.0, Logback1.5.38/1.6.8, JUnit6.0.3/6.1.3. Nenhum novo patch estável posterior na série, sem impedimento de escolha alternativo identificado na leitura. BOM bruto Jackson exige pisos. Não confundir matriz nominal com resolução efetiva.

## Gate4: matriz pré-edição (proposta)
Licenças das famílias verificadas via POM Maven Central (Spring, Jackson, Hibernate7, Tomcat, Hikari, Log4j, Nimbus Apache2; pgJDBC BSD2; Checker MIT; JUnit EPL2; Mockito MIT; Flyway community Apache2 conforme mantenedor; Logback EPL1/LGPL2.1 dual conforme mantenedor). Fontes POM oficiais por coordenada em Maven Central, guia de migração e BOM acima; transitivos naturais devem ser documentados e reavaliados, nova obrigação relevante exige decisão. Escopos conforme árvore atual, proposta pode variar na resolução.

| Grupo / coordenada Maven ou propriedade | Atual | BOM4.1.4 | Proposta | Origem/escopo, motivo/risco, licença |
|---|---|---|---|---|
| 1 org.springframework.boot:spring-boot-starter-parent / dependencies, plugin | 3.5.16 | 4.1.4 | 4.1.4 | parent/build, modularização, Apache2, risco major |
| 2 org.springframework:* (core/beans/context/web/webmvc/expression/aop/orm/jdbc/tx/aspects/test) | 6.2.19 | 7.0.12 | BOM | trans. compile/test, Java21, risco APIs e imports, Apache2 |
| 3 org.springframework.security:* (config/web/core/crypto/oauth2-core/resource-server/jose) | 6.5.11 | 7.1.4 | BOM | trans. compile, preservar JWT/BCrypt, risco matching e Nimbus, Apache2 |
| 4 org.springframework.boot:spring-boot-starter-web → starter-webmvc | 3.5.16 | 4.1.4 | trocar | direto compile, MVC modular, Apache2 |
| 4 starter-validation / starter-data-jpa / starter-security | 3.5.16 | 4.1.4 | preservar artefatos | direto compile, modularização trans., Apache2 |
| 4 starter-oauth2-resource-server → starter-security-oauth2-resource-server | 3.5.16 | 4.1.4 | trocar | direto compile, nome oficial, Apache2 |
| 4 flyway-core → spring-boot-starter-flyway | 11.7.2 | 4.1.4 starter | trocar | direto compile, auto-config oficial modular, Apache2 |
| 5 jackson-bom.version / tools.jackson.core:* | 2.21.10 antigo significado | 3.1.9 | 3.1.10 | property BOM, trans. compile, piso correções, Apache2, imports existentes não adaptados |
| 5 jackson-2-bom.version / com.fasterxml.jackson.core/datatype/dataformat | 2.21.10 | 2.21.9 | 2.21.10 se natural | property piso, trans. compile se requerido naturalmente (Flyway TOML etc), sem ponte deliberada, Apache2 |
| 6 org.springframework.data:spring-data-jpa/commons | 3.5.13 | 4.1.4 (Data2026.0.4) | BOM | trans.compile, queries/ownership, Apache2 |
| 6 org.hibernate.orm:hibernate-core | 6.6.53.Final | 7.4.18.Final | BOM | trans.compile, JSONB/schema, Apache2, regressão |
| 6 org.hibernate.validator:hibernate-validator | 8.0.3.Final | 9.1.6.Final | BOM | trans.compile, validação, Apache2 |
| 6 org.flywaydb:flyway-core/database-postgresql | 11.7.2 | 12.4.0 | core trans. via starter, módulo PostgreSQL direto mantido | compile, migrations V1/V2 intactas, Community Apache2 |
| 6 org.postgresql:postgresql / postgresql.version | 42.7.15 | 42.7.15 | manter override 42.7.15 | direto compile, BSD2, proteção D019 |
| 6 org.checkerframework:checker-qual | 3.55.1 | transitivo pgJDBC | 3.55.1 natural | runtime MIT, autorização prévia, não declarar |
| 6 com.zaxxer:HikariCP | 6.3.3 | 7.0.2 | BOM | trans.compile, Apache2, conexão |
| 7 org.apache.tomcat.embed:* / tomcat.version | 10.1.63 | 11.0.30 | retirar override antigo, BOM | trans.compile, Servlet6.1, Apache2, fix dezembro confirmado |
| 8 org.apache.logging.log4j:log4j-api/to-slf4j / log4j2.version | 2.25.5 | 2.25.6 | BOM, retirar override | trans.compile, Apache2, mantém fix |
| 8 ch.qos.logback:logback-core/classic | 1.5.34 | 1.5.38 | BOM | trans.compile, EPL/LGPL dual, logging |
| 9 spring-boot-starter-test → starter-webmvc-test | 3.5.16 | 4.1.4 | trocar (inclui starter-test) | direto test, MockMvc existente, Apache2 |
| 9 org.junit.jupiter:* / platform | 5.12.2 / 1.12.2 | 6.0.3 | BOM | trans.test, EPL2, major tests |
| 9 org.mockito:* | 5.17.0 | 5.23.0 | BOM | trans.test, MIT |
| 9 org.assertj:assertj-core | 3.27.7 | 3.27.7 | BOM | trans.test, Apache2 |
| 10 com.nimbusds:nimbus-jose-jwt | 9.37.4 | 10.9.1 esperado Security | BOM natural | trans.compile, Apache2, preservar JWT behavior |
| 10 Jakarta APIs, Micrometer, SLF4J, JAXB, JSONPath/JSON-Smart, ByteBuddy e demais | árvore base 106 | transitivos naturais BOM | resolver/compare, sem overrides arbitrários | escopos existentes, licenças a conferir por artefato novo relevante |

Start webmvc, resource-server e Flyway POMs oficiais 4.1.4 confirmados HTTP200. Nove testes usam AutoConfigureMockMvc antigo; novo import oficial org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc. Não há DataJpaTest ou org.springframework.security.test no código, não adicionar starters extras indiscriminadamente. SecurityConfig utiliza Jackson2 ObjectMapper, teste imports Jackson2; compile pode falhar ou Jackson2 natural existir sem bean compatível; diagnosticar sem ponte ou editar Java. Não presumir compatibilidade funcional.

## Gate5: tratamento Jackson preventivo
CVE-2026-142547 (core, moderada; 2.6.0–<2.21.10 e 3.0.0–<3.1.10 linhas relevantes) [mantenedor](https://github.com/FasterXML/jackson-core/security/advisories/GHSA-qfgh-52x5-cx93), CVE-2026-142546 (databind moderada, 2.0.0–<2.21.10 e 3.0.0–<3.1.10) [mantenedor](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-wvjw-39xc-4jxc), CVE-2026-150521 (databind moderada, 2.12–<2.18.13 e 2.19–<2.21.10, 3.0–<3.1.10) [mantenedor](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-6rrf-47c2-6jh9). Outras linhas não candidatas também têm faixas/fixes próprios, não misturar. GHSA-268j-6pjg-73vh correção nas [release 3.1.10](https://github.com/FasterXML/jackson/wiki/Jackson-Release-3.1.10) e [2.21.10](https://github.com/FasterXML/jackson/wiki/Jackson-Release-2.21.10), severidade/faixa específica não confirmada. CVE142548 moderada já corrigida 2.21.9, API removida em 3. Nenhum patch posterior LTS encontrado. JSON externo é superfície potencial, condições específicas polimórficas não observadas; não habilitar, não explorar. Aplicar propriedade jackson-bom.version 3.1.10, jackson-2-bom.version 2.21.10 só para família naturalmente resolvida, não adicionar bridge.

## Gates 6–7: alteração candidata e resolução efetiva
Baseline novo capturado mvn -B help:effective-pom, dependency:tree e dependency:list, todos exit0. POM candidato apenas parent 3.5.16→4.1.4, jackson-bom.version 2.21.10→3.1.10 (propriedade agora família 3), retirada overrides Tomcat10.1.63 e Log4j2.25.5 em favor de BOM11.0.30/2.25.6 corrigidos, pgJDBC42.7.15 mantido. Quatro starters conforme plano: webmvc, security-oauth2-resource-server, starter-flyway (módulo PG mantido) e webmvc-test. Java21 e demais campos preservados. Resolução final effective POM, tree, list, resolve-plugins exit0 (Maven 3.9.12). Após primeira resolução, nenhum Jackson2 core/databind/TOML natural; somente annotations 2.21, artefato compartilhado oficialmente gerenciado pelo [BOM Jackson3.1.10](https://repo.maven.apache.org/maven2/tools/jackson/jackson-bom/3.1.10/jackson-bom-3.1.10.pom) que declara jackson.version.annotations=2.21. Retirado override condicional jackson-2-bom.version; tree/list permaneceram byte a byte idênticos, sem reduzir proteção de artefato efetivo. Caso família 2 volte naturalmente, aplicar piso2.21.10 e reauditar. Não há ponte deliberada.

Árvore efetiva: 106→125 (68 compile/12 runtime/26 test → 84 compile/11 runtime/30 test), 32 adicionados, 13 removidos, 71 alterados de versão e 22 mantidos. Novos módulos Boot4.1.4 e Jackson3.1.10 são modularização necessária; novos transitivos Hibernate Models1.1.2 runtime (Apache2, modelo Hibernate), Commons Logging1.3.6 compile (Apache2, logging Spring; spring-jcl removido pelo Framework7), JSpecify1.0.1 compile (Apache2, anotações nullness Spring). Sem nova funcionalidade arquitetural, sem AMQP, engine, dependência adicional paga ou nova obrigação relevante. PostgreSQL JDBC42.7.15 e Checker Qual3.55.1 runtime preservados exatamente. Framework7.0.12, Security7.1.4, Data4.1.4, Hibernate7.4.18.Final, Tomcat11.0.30, Flyway12.4.0, Hikari7.0.2, Logback1.5.38, Log4j2.25.6, Nimbus10.9.1, Jakarta Persistence3.2.0, Validation3.1.1, JUnit6.0.3 e Mockito5.23 resolvidos. Nenhuma segunda família Jackson2 nem versão antiga pgJDBC. Arquivos de evidência forja-15413-before-{effective-pom,tree,list}.txt, forja-15413-final-{effective-pom,tree,list}.txt e forja-15413-plugins.log, mantidos no diretório temporário de logs. Comparação completa abaixo.

| Coordenada | Antes | Depois | Delta |
|---|---|---|---|
| ch.qos.logback:logback-classic | 1.5.34 (compile) | 1.5.38 (compile) | alterado |
| ch.qos.logback:logback-core | 1.5.34 (compile) | 1.5.38 (compile) | alterado |
| com.fasterxml:classmate | 1.7.3 (compile) | 1.7.3 (compile) | mantido |
| com.fasterxml.jackson.core:jackson-annotations | 2.21 (compile) | 2.21 (compile) | mantido |
| com.fasterxml.jackson.core:jackson-core | 2.21.10 (compile) | — | removido |
| com.fasterxml.jackson.core:jackson-databind | 2.21.10 (compile) | — | removido |
| com.fasterxml.jackson.dataformat:jackson-dataformat-toml | 2.21.10 (compile) | — | removido |
| com.fasterxml.jackson.datatype:jackson-datatype-jdk8 | 2.21.10 (compile) | — | removido |
| com.fasterxml.jackson.datatype:jackson-datatype-jsr310 | 2.21.10 (compile) | — | removido |
| com.fasterxml.jackson.module:jackson-module-parameter-names | 2.21.10 (compile) | — | removido |
| com.github.stephenc.jcip:jcip-annotations | 1.0-1 (compile) | — | removido |
| com.jayway.jsonpath:json-path | 2.9.0 (test) | 2.10.0 (test) | alterado |
| com.nimbusds:nimbus-jose-jwt | 9.37.4 (compile) | 10.9.1 (compile) | alterado |
| com.sun.istack:istack-commons-runtime | 4.1.2 (runtime) | 4.1.2 (runtime) | mantido |
| com.vaadin.external.google:android-json | 0.0.20131108.vaadin1 (test) | 0.0.20131108.vaadin1 (test) | mantido |
| com.zaxxer:HikariCP | 6.3.3 (compile) | 7.0.2 (compile) | alterado |
| commons-logging:commons-logging | — | 1.3.6 (compile) | adicionado |
| io.micrometer:micrometer-commons | 1.15.12 (compile) | 1.17.4 (compile) | alterado |
| io.micrometer:micrometer-observation | 1.15.12 (compile) | 1.17.4 (compile) | alterado |
| io.smallrye:jandex | 3.2.0 (runtime) | — | removido |
| jakarta.activation:jakarta.activation-api | 2.1.4 (runtime) | 2.1.4 (runtime) | mantido |
| jakarta.annotation:jakarta.annotation-api | 2.1.1 (compile) | 3.0.0 (compile) | alterado |
| jakarta.inject:jakarta.inject-api | 2.0.1 (runtime) | 2.0.1 (runtime) | mantido |
| jakarta.persistence:jakarta.persistence-api | 3.1.0 (compile) | 3.2.0 (compile) | alterado |
| jakarta.transaction:jakarta.transaction-api | 2.0.1 (compile) | 2.0.1 (compile) | mantido |
| jakarta.validation:jakarta.validation-api | 3.0.2 (compile) | 3.1.1 (compile) | alterado |
| jakarta.xml.bind:jakarta.xml.bind-api | 4.0.5 (runtime) | 4.0.5 (runtime) | mantido |
| net.bytebuddy:byte-buddy | 1.17.8 (runtime) | 1.18.17 (runtime) | alterado |
| net.bytebuddy:byte-buddy-agent | 1.17.8 (test) | 1.18.17 (test) | alterado |
| net.minidev:accessors-smart | 2.5.2 (test) | 2.6.1 (test) | alterado |
| net.minidev:json-smart | 2.5.2 (test) | 2.6.1 (test) | alterado |
| org.antlr:antlr4-runtime | 4.13.2 (compile) | 4.13.2 (compile) | mantido |
| org.apache.logging.log4j:log4j-api | 2.25.5 (compile) | 2.25.6 (compile) | alterado |
| org.apache.logging.log4j:log4j-to-slf4j | 2.25.5 (compile) | 2.25.6 (compile) | alterado |
| org.apache.tomcat.embed:tomcat-embed-core | 10.1.63 (compile) | 11.0.30 (compile) | alterado |
| org.apache.tomcat.embed:tomcat-embed-el | 10.1.63 (compile) | 11.0.30 (compile) | alterado |
| org.apache.tomcat.embed:tomcat-embed-websocket | 10.1.63 (compile) | 11.0.30 (compile) | alterado |
| org.apiguardian:apiguardian-api | 1.1.2 (test) | 1.1.2 (test) | mantido |
| org.aspectj:aspectjweaver | 1.9.25.1 (compile) | 1.9.27 (compile) | alterado |
| org.assertj:assertj-core | 3.27.7 (test) | 3.27.7 (test) | mantido |
| org.awaitility:awaitility | 4.2.2 (test) | 4.3.0 (test) | alterado |
| org.checkerframework:checker-qual | 3.55.1 (runtime) | 3.55.1 (runtime) | mantido |
| org.eclipse.angus:angus-activation | 2.0.3 (runtime) | 2.0.3 (runtime) | mantido |
| org.flywaydb:flyway-core | 11.7.2 (compile) | 12.4.0 (compile) | alterado |
| org.flywaydb:flyway-database-postgresql | 11.7.2 (compile) | 12.4.0 (compile) | alterado |
| org.glassfish.jaxb:jaxb-core | 4.0.9 (runtime) | 4.0.9 (runtime) | mantido |
| org.glassfish.jaxb:jaxb-runtime | 4.0.9 (runtime) | 4.0.9 (runtime) | mantido |
| org.glassfish.jaxb:txw2 | 4.0.9 (runtime) | 4.0.9 (runtime) | mantido |
| org.hamcrest:hamcrest | 3.0 (test) | 3.0 (test) | mantido |
| org.hibernate.common:hibernate-commons-annotations | 7.0.3.Final (runtime) | — | removido |
| org.hibernate.models:hibernate-models | — | 1.1.2 (runtime) | adicionado |
| org.hibernate.orm:hibernate-core | 6.6.53.Final (compile) | 7.4.18.Final (compile) | alterado |
| org.hibernate.validator:hibernate-validator | 8.0.3.Final (compile) | 9.1.6.Final (compile) | alterado |
| org.jboss.logging:jboss-logging | 3.6.3.Final (compile) | 3.6.3.Final (compile) | mantido |
| org.jspecify:jspecify | — | 1.0.1 (compile) | adicionado |
| org.junit.jupiter:junit-jupiter | 5.12.2 (test) | 6.0.3 (test) | alterado |
| org.junit.jupiter:junit-jupiter-api | 5.12.2 (test) | 6.0.3 (test) | alterado |
| org.junit.jupiter:junit-jupiter-engine | 5.12.2 (test) | 6.0.3 (test) | alterado |
| org.junit.jupiter:junit-jupiter-params | 5.12.2 (test) | 6.0.3 (test) | alterado |
| org.junit.platform:junit-platform-commons | 1.12.2 (test) | 6.0.3 (test) | alterado |
| org.junit.platform:junit-platform-engine | 1.12.2 (test) | 6.0.3 (test) | alterado |
| org.mockito:mockito-core | 5.17.0 (test) | 5.23.0 (test) | alterado |
| org.mockito:mockito-junit-jupiter | 5.17.0 (test) | 5.23.0 (test) | alterado |
| org.objenesis:objenesis | 3.3 (test) | 3.3 (test) | mantido |
| org.opentest4j:opentest4j | 1.3.0 (test) | 1.3.0 (test) | mantido |
| org.ow2.asm:asm | 9.7.1 (test) | 9.11.1 (test) | alterado |
| org.postgresql:postgresql | 42.7.15 (compile) | 42.7.15 (compile) | mantido |
| org.skyscreamer:jsonassert | 1.5.3 (test) | 1.5.3 (test) | mantido |
| org.slf4j:jul-to-slf4j | 2.0.18 (compile) | 2.0.20 (compile) | alterado |
| org.slf4j:slf4j-api | 2.0.18 (compile) | 2.0.20 (compile) | alterado |
| org.springframework:spring-aop | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-aspects | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-beans | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-context | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-core | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-expression | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-jcl | 6.2.19 (compile) | — | removido |
| org.springframework:spring-jdbc | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-orm | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-test | 6.2.19 (test) | 7.0.12 (test) | alterado |
| org.springframework:spring-tx | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-web | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework:spring-webmvc | 6.2.19 (compile) | 7.0.12 (compile) | alterado |
| org.springframework.boot:spring-boot | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-autoconfigure | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-data-commons | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-data-jpa | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-flyway | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-hibernate | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-http-converter | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-jackson | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-jdbc | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-jpa | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-persistence | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-resttestclient | — | 4.1.4 (test) | adicionado |
| org.springframework.boot:spring-boot-security | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-security-oauth2-resource-server | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-servlet | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-sql | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-starter | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-starter-data-jpa | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-starter-flyway | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-starter-jackson | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-starter-jackson-test | — | 4.1.4 (test) | adicionado |
| org.springframework.boot:spring-boot-starter-jdbc | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-starter-json | 3.5.16 (compile) | — | removido |
| org.springframework.boot:spring-boot-starter-logging | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-starter-oauth2-resource-server | 3.5.16 (compile) | — | removido |
| org.springframework.boot:spring-boot-starter-security | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-starter-security-oauth2-resource-server | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-starter-test | 3.5.16 (test) | 4.1.4 (test) | alterado |
| org.springframework.boot:spring-boot-starter-tomcat | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-starter-tomcat-runtime | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-starter-validation | 3.5.16 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.boot:spring-boot-starter-web | 3.5.16 (compile) | — | removido |
| org.springframework.boot:spring-boot-starter-webmvc | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-starter-webmvc-test | — | 4.1.4 (test) | adicionado |
| org.springframework.boot:spring-boot-test | 3.5.16 (test) | 4.1.4 (test) | alterado |
| org.springframework.boot:spring-boot-test-autoconfigure | 3.5.16 (test) | 4.1.4 (test) | alterado |
| org.springframework.boot:spring-boot-tomcat | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-transaction | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-validation | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-web-server | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-webmvc | — | 4.1.4 (compile) | adicionado |
| org.springframework.boot:spring-boot-webmvc-test | — | 4.1.4 (test) | adicionado |
| org.springframework.data:spring-data-commons | 3.5.13 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.data:spring-data-jpa | 3.5.13 (compile) | 4.1.4 (compile) | alterado |
| org.springframework.security:spring-security-config | 6.5.11 (compile) | 7.1.4 (compile) | alterado |
| org.springframework.security:spring-security-core | 6.5.11 (compile) | 7.1.4 (compile) | alterado |
| org.springframework.security:spring-security-crypto | 6.5.11 (compile) | 7.1.4 (compile) | alterado |
| org.springframework.security:spring-security-oauth2-core | 6.5.11 (compile) | 7.1.4 (compile) | alterado |
| org.springframework.security:spring-security-oauth2-jose | 6.5.11 (compile) | 7.1.4 (compile) | alterado |
| org.springframework.security:spring-security-oauth2-resource-server | 6.5.11 (compile) | 7.1.4 (compile) | alterado |
| org.springframework.security:spring-security-web | 6.5.11 (compile) | 7.1.4 (compile) | alterado |
| org.xmlunit:xmlunit-core | 2.10.4 (test) | 2.11.0 (test) | alterado |
| org.yaml:snakeyaml | 2.4 (compile) | 2.6 (compile) | alterado |
| tools.jackson.core:jackson-core | — | 3.1.10 (compile) | adicionado |
| tools.jackson.core:jackson-databind | — | 3.1.10 (compile) | adicionado |

## Gate8: segurança da árvore candidata
OSV querybatch 125/125 respostas, zero pares/avisos retornados (forja-15413-osv.json); não equivale a ausência de vulnerabilidades. Os nove advisories históricos por GHAD (4 críticos, 2 altos, 3 moderados) não retornaram mais no candidato. [Matriz de origem 15.4.9](SECURITY_AUDIT_15_4_9.md) e [matriz de 45 avisos Spring 15.4.10](SPRING_MIGRATION_STUDY_15_4_10.md) permanecem intactas; reavaliadas por versão real 4.1.4/7.0.12/7.1.4. Histórico:

| CVE / GHSA | Severidade GHAD | Família efetiva / fix OSS da linha candidata | Aplicabilidade anterior / risco |
|---|---|---|---|
| CVE-2026-59414 / qrf8-rpgm-gx6r | crítica | Boot4.1.4 / 4.1.3 | EndpointRequest/PathRequest não usados |
| CVE-2026-59273 / jvvm-h938-83p5 | moderada | Security7.1.4 / 7.1.3 | ELRequestMatcher ausente |
| CVE-2026-59276 / vj7f-9q44-g5xv | moderada | Security7.1.4 / 7.1.1 | mecanismos específicos ausentes, BCrypt/JWT |
| CVE-2026-59282 / 96vf-qc2m-7q49 | alta | Framework7.0.12 / 7.0.9 | binding específico ausente |
| CVE-2026-47889 / 53cv-4frm-9p27 | alta | Framework7.0.12 / 7.0.9 | WebFlux/Jetty ausentes |
| CVE-2026-59281 / 549f-4rpc-3rw9 | moderada | Framework7.0.12 / 7.0.9 | JSON, não EscapedErrors HTML |
| CVE-2026-59313 / cqhh-73qg-8434 | crítica (mantenedor LOW) | Framework7.0.12 / 7.0.9 | SSE funcional ausente |
| CVE-2026-47890 / j9f9-w8pj-32f8 | crítica | Framework7.0.12 / 7.0.9 | SSE views ausentes |
| CVE-2026-47884 / pc63-qcmh-9cmg | crítica | Framework7.0.12 / 7.0.9 | XsltView ausente |

Fontes oficiais individuais em https://spring.io/security/cve-2026-<número>/ e GHAD conforme matriz anterior. Correção por versão resolvida local, não publicada, não teste funcional. Suplementares novembro/dezembro do estudo: Framework7.0.11/12, Boot4.1.3/4, Security7.1.3/4 e Micrometer1.17.4 atingidos pela árvore real; condições ausentes conforme estudos anteriores, reavaliar após adaptar funcionalidade; não generalizar risco. 18 Tomcat suplementares (matriz anterior) corrigidos 11.0.30 conforme [Apache](https://tomcat.apache.org/security-11.html); Log4j2.25.6 atinge fix2.25.5 [Apache](https://logging.apache.org/security.html). PgJDBC 16 avisos corrigidos pela mesma versão42.7.15 preservada (matriz [15.4.12](PGJDBC_SECURITY_UPDATE_15_4_12.md)); checker-qual3.55.1 inalterado. Jackson piso3.1.10 efetivo corrige 3 CVEs moderadas identificadas e release notes confirmam GHSA-268j, severidade/faixa individual não confirmada; não inventar. Jackson2 core/databind ausentes. Nenhum novo aviso retornado no OSV, fontes oficiais anteriores revalidadas, sem alegar cobertura integral. Risco residual: candidata não compila, não tem verificação funcional, build/segurança/JSONB/contratos pendentes; stack remota permanece Boot3.5 sem OSS e seus avisos históricos. Não aceitar riscos unilateralmente.

## Gates 9–11: diagnóstico, preservação e testes possíveis
Maven -B clean exit0 (somente target gerado no checkout isolado para evitar classes velhas). mvn -B compile exit1, test-compile exit1, verify exit1: os três comandos falham em compile do código de produção, plugin maven-compiler-plugin3.15.0, 56 fontes Java21, quatro erros idênticos. Não foi alcançada compilação de testes nem execução de testes backend. Logs forja-15413-clean.log, compile.log, test-compile.log e verify.log. Não modificar código/imports para contornar.

| Arquivo/classe / local | Símbolo / erro real | Causa | Adaptação futura proposta, não executada | Complexidade/risco/testes |
|---|---|---|---|---|
| SecurityConfig.java:12:38 | package com.fasterxml.jackson.databind does not exist | family 2 databind removida, Jackson3 nativo em tools.jackson | avaliar import tools.jackson.databind e JsonMapper conforme guia oficial | média/alto risco contrato de erros |
| SecurityConfig.java:120:55 authenticationEntryPoint | cannot find symbol class ObjectMapper | mesmo import | adaptar tipo/bean Jackson3, preservar 401 JSON e assinatura funcional | média/alto, auth e integration |
| SecurityConfig.java:128:45 accessDeniedHandler | cannot find symbol class ObjectMapper | mesmo import | adaptar tipo/bean, preservar 403 JSON | média/alto, auth e ownership |
| SecurityConfig.java:134:70 writeJsonError | cannot find symbol class ObjectMapper | mesmo import | adaptar writer Jackson3 preservando conteúdo status/error/message, IOException | média/alto, auth/API |

Fonte [guia migração](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide). Próxima etapa somente se autorizada. Inspeção estática identificou nove arquivos teste com AutoConfigureMockMvc antigo (novo org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc) e testes com imports Jackson2 JsonNode/ObjectMapper, mas NÃO foram erros compilados observados; são potenciais bloqueios depois de adaptar produção. Security, Hibernate/Jakarta, Flyway, configuração, plugins: nenhum erro adicional observado antes bloqueio; compatibilidade em execução não demonstrada. Não declarar testes validados.

Gate10: diff protegido de backend/src, frontend, workflows, docker-compose.yml, CP001, REQUIREMENTS_INDEX exit0. SecurityConfig preserva JWT HS256, BCrypt, stateless, três públicos health/register/login, me e demais protegidos, JSON401/403, CORS explícito sem wildcard/credentials, CSRF desabilitado exclusivamente Bearer stateless sem cookie. TTL86400, claims, sessionStorage, sem refresh/cookies, ownership por usuário e 404 uniforme, D-011 config.url DRAFT/INVALID_URL, contratos, UUID/Instant/JSONB, paginação e ordenação, transações, cascatas, ddl-auto=validate/open-in-view=false, migrations V1/V2 intactos via código idêntico, não confirmação funcional na stack4.

Gate11 frontend separado via git archive HEAD frontend (árvore idêntica), npm ci/lint/test/build/typecheck/audit/audit--omit-dev exit0, 150/150 em 8 arquivos (4,26s), audits zero, ESLint9.39.5 aviso de suporte preservado; sem conexão ao backend antigo para E2E. **Testes novos: frontend 150/150, backend 0/179, E2E 0/12.** 191 bloqueados por compilação de produção, sem infraestrutura PG criada, não iniciar backend antigo. Baseline341 histórico distinto. Logs forja-15413-ci.log, lint.log, test.log, build.log, typecheck.log, audit.log, auditprod.log.

## Gate12–17: cenário B, revisão, recuperação
Parecer independente Gate12 favorável ao cenário B doc-only, revisor da sessão Dot: conferiu POM diff, versões e árvore real 106→125, hash candidato/diff, logs compile/test-compile/verify (4 erros iguais SecurityConfig), 150/150 frontend e lint/build/tsc/audits0/0, escopo protegido, matriz de avisos e documentos. Conferiu resumo OSV local, não reexecutou 125 queries. GHSA268j severidade/faixa não confirmadas; sem aprovação funcional do Boot4. Publicação documental autorizada no cenário B, ainda não executada neste registro. Gitleaks histórico 38 commits examinados (Git39), 1,57MB, exit0 sem leaks. Cópia frontend e ZIP descartáveis removidos; nenhum PG criado, 55432/8080/3000 livres, 5432/5433 com PIDs2088/27208/17276 preservados, containers legítimos intactos. Checkout candidato e logs mantidos. POM candidato não compila, não consolidar/push técnico. Candidato local preservado em checkout isolado, backend/pom.xml SHA256 61E46FC3D9AD9623CBF8DBE2917DAFF23E7D926CBCD9B8C936ADF15091A21D46, Git blob 0ad4e837058d78fbf1b031a5a1cdbc9a1f852792, backup diff forja-15413-candidate.diff SHA256 79814C548B746D49F343B99FA45188D9C6AB252761FAB113C2BBB0EF8279759D no diretório temporário de logs. Não descartar. Publicar somente seis Markdown se revisão favorável, nunca POM candidato. Branch remota permanece base stack3.5 (CI documental anterior tecnologia, nunca dizer Spring4). Working tree deliberadamente sujo M backend/pom.xml após publicação, sem staged técnico; não afirmar sincronização integral. CP001/REQ preservados, CP002 apenso, CP003 não criado, progresso 15/26 (57,69%). Etapa 2.2 concluída com ressalvas como diagnóstico, migração funcional bloqueada. Próxima autorização: adaptação específica Jackson3 de produção e testes, preservando contratos, sem ponte ou avanço automático.
