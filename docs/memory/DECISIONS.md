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
