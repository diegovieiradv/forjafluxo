# Log de Decisões — Forja Fluxo

## Decisões documentadas com IDs

### D-001: Adoção do Prompt Mestre 2.3
- **Data**: 2026-12-14
- **Decisão**: Adotar o Prompt Mestre 2.3 como metodologia de desenvolvimento
- **Racional**: Metodologia externa/proprietária que guia o ciclo de desenvolvimento
- **Consequências**: Todos os prompts subsequentes devem seguir a estrutura PM 2.3

### D-002: Renomeação pública FlowForge → Forja Fluxo
- **Data**: 2026-12-14
- **Decisão**: Mudança oficial do nome da marca
- **Detalhes**:
  - Marca pública: **Forja Fluxo**
  - Identificadores técnicos preservados (pacotes, constantes, variáveis)
- **Identificadores preservados**:
  - Pacotes Java: `com.flowforge.*`
  - Constantes: `FLOWFORGE_*`
  - JWT claims: `flowforge.token`, `ISSUER`, `service=flowforge`
  - Arquivos: migrations, container_names, variáveis de ambiente

### D-003: pom.xml — uso de `<description>`
- **Data**: não registrada na memória (observado no repositório em 2026-12-14)
- **Decisão**: o `backend/pom.xml` declara `<name>flowforge</name>` e
  `<description>Forja Fluxo backend — fundação inicial</description>` —
  identificador técnico (`flowforge`) preservado, descrição com a marca nova
- **Status**: confirmado no arquivo (nenhuma alteração necessária)

### D-004: Screenshots E2E versionados
- **Data**: 2026-12-14
- **Decisão**: Versionar screenshots de testes E2E
- **Racional**: Rastreabilidade e documentação visual

### D-005: E2E workflow_dispatch
- **Data**: 2026-12-14
- **Decisão**: Executar testes E2E como `workflow_dispatch` manual
- **Racional**: Necessário para CI/CD controlado

### D-006: docs/memory como canônico
- **Data**: 2026-12-14
- **Decisão**: `docs/memory/` é a fonte canônica para memória do projeto
- **Ação**: `.opencode/PROJECT_MEMORY.md` convertido em stub

### D-007: LICENSE MIT
- **Data**: 2026-12-14
- **Decisão**: adicionar LICENSE MIT ao projeto durante a preparação de publicação
- **Detalhes**:
  - Copyright: 2026 Diego Vieira de Souza
  - **Arquivo NOVO criado no Prompt 15.3** (`LICENSE` na raiz) — o projeto
    **não** tinha licença desde o início
  - Corrigido em 2026-12-14: a redação anterior ("incluída desde o início")
    era falsa

### D-008: Repositório público forjafluxo
- **Data**: 2026-12-14
- **Decisão**: Criar repositório público `forjafluxo`
- **Dono**: diegovieiradv

### D-009: Branch padrão master
- **Data**: 2026-12-14
- **Decisão**: Usar `master` como branch padrão

### D-010: Encerramento Prompt 15 com ressalvas
- **Data**: 2026-12-14
- **Decisão**: Encerrar o Prompt 15
- **Status**: Homologação aprovada com ressalvas

### D-011: Divergência URL Frontend/Backend
- **Data**: 2026-12-14 (via Prompt 15)
- **Decisão**: Manter divergência de tratamento de URL vazia entre frontend e backend
- **Detalhes**: Frontend aceita DRAFT, backend rejeita como INVALID_URL
- **Status**: Decisão mantida, backend NÃO corrigido

### D-012: Porta 5432 intocável
- **Data**: não registrada
- **Decisão**: NUNCA usar a porta 5432
- **Racional**: PostgreSQL nativo do Windows, causa conflito
- **Solução**: Backend usa porta 5433

### D-013: Gates de preparação de publicação (15.2/15.3)
- **Data**: 2026-12-14
- **Decisão**: concluir os gates de preparação de publicação
- **Status**: **Gates 15.3.5–15.3.8 CONCLUÍDOS** (repo `forjafluxo`/branch
  `master`, LICENSE MIT, CI/CD, screenshots E2E). O Prompt 15.3 segue em
  revisão apenas para a correção dos 4 bloqueadores do Gate 8.

### D-014: Contagens de testes padronizadas
- **Data**: 2026-12-14
- **Decisão**: Usar 179/150/12 como contagens oficiais
- **Detalhes**:
  - Backend: 179 testes
  - Frontend: 150 testes
  - E2E: 12 testes

### D-015: Substituição do executor OpenCode → Dot
- **Data**: 2026-12-28
- **Decisão**: O proprietário determinou que o desenvolvimento do projeto Forja Fluxo continuará utilizando o Dot como executor, em substituição ao OpenCode
- **Racional**: Transferência de executor para continuidade do desenvolvimento
- **Consequências**: Todo o trabalho legítimo deve ser consolidado e publicado antes da transferência

### D-016: Correção gradual de segurança (opção B, Prompt 15.4.9)
- **Data**: 2026-12-30 (BRT)
- **Decisão**: O proprietário aprovou expressamente a opção B — auditoria de aplicabilidade, correções graduais gratuitas e compatíveis, testes de regressão, revisão independente, documentação e publicação dentro do escopo autorizado.
- **Restrições**: preservar Spring Boot 3.5.x, Framework 6.2.x e Security 6.5.x, arquitetura, contratos, regras de negócio, autenticação, armazenamento de tokens e decisões anteriores; sem deploy, Prompt 16, serviços pagos ou migração major. Homologação definitiva depende dos gates e do tratamento comprovado dos riscos altos/críticos aplicáveis ou indeterminados.

### D-017: Estudo de migração controlada para Spring Boot 4 (opção B, Prompt 15.4.10)
- **Data**: 2026-12-30 (BRT)
- **Decisão**: O proprietário aprovou expressamente a opção B para planejar migração gradual e controlada para linha Spring Boot 4 com suporte comunitário ativo, exclusivamente como estudo e documentação.
- **Limite**: Não autoriza implementação, alteração de dependências, código, testes, infraestrutura, criação de branch, banco, deploy, aceitação de riscos residuais ou Prompt 16. A futura versão, estratégia e implementação dependem de aprovação específica.
- **Preservação**: D-016 continua válida como decisão histórica; Prompt Mestre 2.3, SMPCC, D-011, D-015, requisitos, contratos e decisões existentes permanecem preservados. Homologação definitiva bloqueada; progresso funcional inalterado (15/26 — 57,69%).

## Decisões não detalhadas (sem IDs específico)

As seguintes decisões estão implícitas na documentação anterior, mas não tiveram IDs explícitos até o momento:

- Escolha de @xyflow/react ^12.12.0 para o editor visual
- Token em sessionStorage em vez de localStorage
- Sem refresh token no JWT
- 404 uniforme para anti-enumeration
- Ordenação fixa do backend (updatedAt DESC, id ASC)
- Sem WebSocket/Realtime atualmente
- Sem histórico de execuções no backend

### D-018: Preparação isolada da migração Spring (opção A, Prompt 15.4.11)
- **Data**: 2027-01-01 (BRT)
- **Decisão**: O proprietário aprovou opção A exclusivamente para a Etapa 1 preparatória, mantendo a estratégia incremental B e D-016/D-017.
- **Escopo**: branch migration/spring-boot-4 a partir de afc63e5fb8f42e6365de439374a1645d6af50833; confirmação das versões, ambiente e baseline, documentação e publicação exclusivamente na branch isolada.
- **Limite**: Spring Boot 4.1.4 candidato inicial, versão definitiva ainda não autorizada; Jackson 3 em avaliação. Sem atualização de dependências, implementação, Etapa 2, merge, deploy, CP003 ou Prompt 16. Homologação definitiva bloqueada.


### D-019: Correção isolada do pgJDBC (opção A, Prompt 15.4.12)
- **Data**: 2027-01-01 (BRT)
- **Decisão**: O proprietário aprovou expressamente a atualização isolada PostgreSQL JDBC 42.7.12 para 42.7.15 na branch migration/spring-boot-4. Registro de autorização, não afirma execução.
- **Preservação**: estratégia B e D-011, D-015 a D-018; master protegida afc63e5fb8f42e6365de439374a1645d6af50833, Spring Boot 4.1.4 candidato ainda não autorizado, Jackson 3 em avaliação.
- **Limite**: apenas backend/pom.xml e documentação; testes, auditoria e commits/push fast-forward exclusivamente branch isolada. Sem Spring, Jackson, outras dependências, código, migrations, CP003, merge, deploy, homologação definitiva, próxima etapa ou Prompt 16.
- **Complemento aprovado**: opção A do proprietário autorizou exclusivamente checker-qual 3.55.1 runtime, transitivo natural obrigatório do POM oficial pgJDBC 42.7.15; não declarar manualmente nem excluir; nenhuma outra dependência autorizada.


### D-020: Migração inicial controlada das dependências Spring (opção A, Prompt 15.4.13)
- **Data**: 2027-01-01 (BRT)
- **Decisão**: Opção A aprovada exclusivamente para Etapa 2.2, estratégia B preservada; alvo Spring Boot 4.1.4 condicionado à revalidação, atualização coordenada do BOM e starters; Java 21, pgJDBC 42.7.15 e checker-qual transitivo autorizado preservados.
- **Limites**: Jackson 3 nativo preferencial, pisos corrigidos, sem ponte deliberada ou migração de código/imports/configuração, sem mudanças funcionais, contratos, testes, master, merge/deploy, CP003, próxima etapa ou Prompt 16. Homologação bloqueada. Registro de autorização, não afirma execução ou validação.
- **Publicação**: gate15 cenário A somente se compile/testes aplicáveis/segurança aprovados; B POM candidato local preservado, apenas diagnóstico documental publicável; C bloqueio de segurança/escopo interrompe alteração técnica e requer decisão.


### D-021: Adaptação mínima ao Jackson 3 (opção A, Prompt 15.4.14)
- **Data**: 2027-01-01 (BRT)
- **Decisão**: opção A aprovada para Etapa 2.3, adaptar somente Jackson3 nativo e imports/APIs de testes diretamente relacionados (incluindo AutoConfigureMockMvc), preservando estratégia incremental B e POM candidato byte a byte.
- **Limites**: preservar D-011 e D-015 a D-020, master, contratos, regras de segurança, arquitetura, testes e checkpoints. Sem mudança de dependências, ponte Jackson2, configurações, frontend, migrations, CP003, merge, deploy, próxima etapa ou Prompt16. Execução e diagnóstico exclusivamente locais, sem commit/push ou workflow remoto até autorização adicional. Registro de autorização, não de validação.

### D-022: Consolidação e publicação controlada da Etapa 2.3 (opção A, Prompt 15.4.15)
- Opção A aprovada: exatamente dois commits separados, técnico e documental, exclusivos da branch migration/spring-boot-4, condicionados aos gates.
- Estratégia incremental B; CI Backend, Frontend e E2E no SHA técnico e Backend/Frontend no documental; master intacta. Preservadas D-011 e D-015 a D-021.
- Autorização não equivale a implementação ou validação. Sem merge, deploy, CP003, Prompt16, avanço automático ou homologação. Nenhuma nova alteração técnica autorizada.

### D-023: Auditoria diagnóstica Spring Security 7 — Etapa 4.1 (opção A, Prompt 15.4.16)
- Opção A aprovada para auditoria diagnóstica da implementação existente, sem alterações técnicas; estratégia incremental B e D-011, D-015 a D-022 preservadas.
- Master preservada; sem staging, commit, push, merge, deploy, CP003, Prompt16, avanço automático ou homologação. Nenhuma correção autorizada. Autorização não equivale a validação.
- Errata expressa do proprietário: seção14, 23 restrições absolutas (apenas correção de contagem); demais instruções preservadas.
- CI histórica 15.4.15 confirmada diretamente no GitHub: técnica SHA 0ea9ab8714476493daf9668ea11cf1fe69ace58b, runs 53225150627 backend 179, 53225150612 frontend150, 53225171366 E2E12, 341/341 e 3/3; documental SHA ebe84a0a73e610a1de9e4f6162e6e4d8ca945030, runs 53225608066 backend179 e 53225607911 frontend150, 329/329 e 2/2. Não constituem novos testes.

### D-024: Correção exclusiva P-01 de limite UTF-8 no cadastro (opção B, Prompt 15.4.17)
- Opção B aprovada: limite 72 bytes UTF-8 no cadastro, excesso HTTP400 no formato de validação, sem truncamento/transformação. Manter mínimo8 e máximo128 caracteres conforme semântica existente subordinados ao limite efetivo, composição minúscula/maiúscula/dígito e demais validações.
- Preservar BCrypt, hashes existentes, login, regras de segurança e estratégia incremental B; testes específicos e regressão integral autorizados. D-011 e D-015 a D-023 preservadas.
- R-02 claims JWT, R-03 fallback chave, R-04 timing/rate limiting, R-05 XSS/logout, R-06 lacunas403/dispatcher, R-07 evidência GHSA incompleta, R-08 depreciações permanecem propostas/ressalvas não aprovadas nem aceitas unilateralmente.
- Sem staging, commit, push, dispatch, master, merge, deploy, CP003, Prompt16, avanço automático ou homologação. Registro de autorização, não de implementação/validação.

## Prompt 15.4.17 — Etapa 4.2 P-01 (01/01/2027 BRT)
D-024 opção B, apenas limite de cadastro72 bytes UTF-8 (8–128 caracteres subordinados, composição e demais validações preservadas), sem truncar/transformar, preservar BCrypt/hash/login. Base migration/spring-boot-4 ebe84a0a73e610a1de9e4f6162e6e4d8ca945030 (42), master afc63e5fb8f42e6365de439374a1645d6af50833 (36). Seis documentos 15.4.16 preservados, relatório diagnóstico SHA67AAD60A49143B420D8EE1D60A7E9719F01C49D6C93288F1F92A1B61D590DA5E intacto; backup PRE 8/8. Antes73 ASCII HTTP500/DB0 log BCrypt72 (preexistente 6.5.11/7.1.4); após HTTP400 JSON password: must be at most 72 bytes in UTF-8, DB0; 71/72 e multibyte72 válidos201; 73/128 e multibyte73 rejeitados400. Exatamente RegisterRequest + novo Utf8PasswordLimit e novo RegistrationPasswordLimitIntegrationTests (13 testes, 14 cenários, spy real never encode rejeitados/persistência zero, original intacto/legacy hash inalterado/login). Gitleaks fixture fictícia estática inicialmente sinalizada generic-api-key, convertida em dinâmica sem suprimir regra e regressão repetida. Final backend192/0/0/0, frontend150/8, E2E12/12 35,1s, 354/354 (341+13) local; HTTP20 adicionais, sem leak/cookie, ownership404 e Flyway checksums exatos. POM blob/árvores125 idênticas, OSV125/125 zero pares, npm audits0/0, Gitleaks sem leaks final, fontes oficiais revisadas, risco GHSA faixa/severidade não confirmada preservado. Parecer independente favorável. Frontend texto antigo permanece por R15, discrepância UX documentada; service direto hipotético fora @Valid não protegido pelo DTO; 403 autorização HTTP ponta a ponta não comprovado. R02–08 mantidos sem aceitação. docs/api somente política D024, REQ/CP001 intactos, CP002 cumulativo, CP003 proibido. Backup FINAL durável e recursos descartáveis limpos, serviços legítimos preservados. Cenário A — P-01 VALIDADA LOCALMENTE. Sem staging, commit, push, dispatch, merge, deploy, homologação, Prompt16 ou avance automático. Progresso15/26 (57,69%). Aguardar autorização expressa de consolidação/publicação após auditoria.
[Relatório completo](BCRYPT_PASSWORD_LIMIT_FIX_15_4_17.md)

### D-025: Consolidação e publicação controlada P-01 (opção A, Prompt 15.4.18)
- Opção A aprovada: exatamente três arquivos técnicos P-01 já validados e oito documentais, dois commits separados e push exclusivamente migration/spring-boot-4, condicionados aos gates. Baseline354, CI técnica Backend/Frontend/E2E e documental Backend/Frontend.
- Estratégia incremental B, D011 e D015 a D024 preservadas. R02–R08 mantidos sem implementação ou aceitação unilateral. Nenhuma alteração técnica adicional autorizada.
- Master preservada; sem merge, deploy, CP003, Prompt16, avanço automático ou homologação definitiva. Registro de autorização, não de validação ou publicação.

## Prompt 15.4.18 — Etapa 4.3 consolidação P-01 (01/01/2027 BRT)
D-025 opção A, estratégia B; base ebe84a0a73e610a1de9e4f6162e6e4d8ca945030 (42 commits), master afc63e5fb8f42e6365de439374a1645d6af50833 (36) intacta. PRE8/8, FINAL81/81 anteriores verificados; 11 candidatos byte-exatos antes D025, novo PRESTAGE16/16, manifesto D863824155DB1DFDB13E6FFF3EDFDE2A181EEE313CDE2D37153001F60005D289. Três técnicos sem alteração adicional, oito documentos autorizados. Nova regressão local 192/150/12=354/354 (179 anteriores+13 novos; 14 cenários P01) sem falhas/erros/skips. 20 HTTP adicionais comprovam 71/72/UTF8=72 HTTP201, 73/128/UTF8>72 HTTP400 exato e DB0, login/hash/ownership preservados. POM/árvores125 idênticos, OSV125/125 zero pares, npm0/0, Gitleaks sem leaks. Revisão independente favorável com ressalvas não impeditivas. Commit técnico único 75214e9afc3407699ebe7fa688721b634a4da608 (43), 3 arquivos +274/-1, push FF exclusivamente migration/spring-boot-4. CI técnica 3/3 no mesmo SHA: [Backend53231098436](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098436) 192/192 (13 novos), [Frontend53231098419](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098419) 150/150, [E2E53231112292](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231112292) 12/12 (30,4s), Boot4.1.4/PG17.12 Health UP. Total oficial técnico354/354. D023/D024 e memória 15.4.15 preservados. API D024 e relatório diagnóstico15.4.16 byte-exatos; consolidação de oito docs para segundo commit e CI automática 2/2, SHA/resultado futuro não presumidos. Ressalvas: UX frontend antiga, service direto hipotético sem @Valid, 403 autorização HTTP não comprovado, defaults Jackson sem cobertura exaustiva, riscos R02–08 e GHSA severidade/faixa não confirmadas preservados. CP001/REQ intactos, CP002 apenso, CP003 inexistente, progresso15/26 (57,69%). Sem merge/deploy/Prompt16, terceira publicação, homologação ou avanço automático. Após CI documental aguardar auditoria Jarvis e autorização expressa.
[Relatório completo](BCRYPT_PASSWORD_LIMIT_FIX_15_4_17.md)

### D-026: Exceção documental pontual E01–E03 e retomada do segundo commit P-01 (opção A, Prompt 15.4.18.1)
- Opção A aprovada exclusivamente para concluir o Gate12 bloqueado do 15.4.18, sem reiniciar etapa técnica. E01 D07 BCRYPT_PASSWORD_LIMIT_FIX_15_4_17.md linha9, E02 D07 linha43 e E03 D06 SPRING_SECURITY_AUDIT_15_4_16.md linha53: exatamente um espaço ASCII final (0x20) preexistente em cada, físico, staged, PRESTAGE, FINAL parcial e histórico15.4.17 idênticos.
- Preservar bytes e hashes históricos; git diff --cached --check retorna de fato exit2 pelos três alertas, não falsificar/suprimir ou alterar configuração. Qualquer alerta adicional/diferente é bloqueante. Exceção pontual apenas nesta publicação, não precedente para futuras validações.
- Autorizado somente segundo commit documental original (oito docs) e push FF somente migration/spring-boot-4, CI Backend/Frontend 2/2, 342 testes. Primeiro técnico 75214e9 já publicado com CI3/3 354/354, não repetir.
- Preservadas D011 e D015–D025, estratégia B, master, Prompt Mestre/SMPCC, CP001/REQ e CP002 cumulativo. Sem mudança técnica, terceiro commit, merge/deploy, CP003, Prompt16, avanço automático ou homologação definitiva. Autorização não equivale a resultado futuro de publicação.

## Prompt 15.4.18.1 — Retomada documental controlada (D-026)
Opção A expressa, somente exceção histórica E01–E03, sem repetir etapa técnica. Ponto inicial HEAD/remoto real75214e9afc3407699ebe7fa688721b634a4da608 (43), pai ebe84a0, master afc63e5fb8f42e6365de439374a1645d6af50833 (36). Tracking antes ebe84a0 e atualizado por fetch explícito somente branch autorizada para75214e9, sem tocar working tree/stage/HEAD/master. Oito documentos staged, nenhum unstaged. PRESTAGE16/16 e FINAL parcial64/64 verificados; novo PRE 14 arquivos manifesto C6387B13D5CD151D25E50C98C864EACAA077F24C1002A5DAF8AA84098A939114. CI técnica histórica confirmada GitHub no SHA75214e9: [Backend53231098436](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098436)192, [Frontend53231098419](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231098419)150, [E2E53231112292](https://github.com/diegovieiradv/forjafluxo/actions/runs/53231112292)12, total354/354 3/3, não novos testes.
Bloqueio original Gate12: git diff --cached --check exit2 apenas três espaços finais históricos; E01 D07 linha9, E02 D07 linha43, E03 D06 linha53. Cada linha física, staged, PRESTAGE, FINAL parcial e histórico15.4.17 integralmente igual, exatamente um espaço ASCII0x20, nenhuma outra mensagem/alerta (6 linhas brutas = 3 cabeçalhos + 3 linhas de evidência). D026 autorizou preservar os 3, resultado real exit2 não ocultado nem convertido em zero, sem alterar configuração. Não autoriza quarto alerta nem exceções futuras. D01 API D024 SHA0C349EDBCF1D8637E28C494A66BE3B6059F9C439BA944AA3C7801B211F5A90E2 e D06 SHA67AAD60A49143B420D8EE1D60A7E9719F01C49D6C93288F1F92A1B61D590DA5E byte-exatos. D07 histórico original SHA35C33A8D3F10C3A3E4BB4FA65D477B838635789BD9F8472542710CE0D043A05A preservado como prefixo, versão acumulada antes retomada SHA CBC5405D5614D0E80C8153E7E1A42C4555349B41249DC2B20B21D5A23EE6EE1F. Oito docs somente, seis apêndices, CP001/REQ intactos, CP002 cumulativo, CP003 inexistente. Segundo commit/push documental depende revisão e controles finais, CI2/2 342/342 será confirmada depois, não antecipar SHA/resultado.
Progresso15/26 (57,69%), estratégia B, ressalvas UX frontend antiga, invocação direta AuthService sem @Valid, 403 ponta a ponta não comprovado, defaults Jackson sem cobertura exaustiva, riscos R02–08 e GHSA severidade/faixa incompletas preservados. Sem alteração técnica, repetir E2E/CI técnica, terceiro commit, master, merge/deploy, CP003, Prompt16 ou homologação. Aguardar auditoria e autorização sobre próxima etapa.
[Registro técnico cumulativo](BCRYPT_PASSWORD_LIMIT_FIX_15_4_17.md)
