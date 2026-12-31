# Checkpoint 002 — Publicação Oficial e Ponto de Transferência de Executor

> **Registro fiel do ponto de transferência OpenCode → Dot (2026-12-28).**
> Este checkpoint consolida o estado real verificado do projeto no momento da
> substituição do executor. Nenhum dado foi inferido: todos os itens abaixo
> correspondem a evidências verificadas (Git, GitHub Actions e working tree).

## 1. Estado do repositório

| Item | Valor |
|------|-------|
| Branch | `master` |
| Sincronização | `master` = `origin/master` |
| HEAD | `a9149664eb8dc2b5f440277632141c8912dd145b` |
| Total de commits | 29 |
| Repositório GitHub | **PUBLIC** — https://github.com/diegovieiradv/forjafluxo |

## 2. Progresso funcional

- **Etapa concluída**: 15 de 26 prompts = **57,69%**
- Prompts 1–15: concluídos/homologados
- Prompt 16: bloqueado (aguardando aprovação de publicação)
- Prompts 17–26: planejados

## 3. Publicação do repositório

- Repositório `forjafluxo` (dono: `diegovieiradv`) criado e confirmado
  **PUBLIC** via API GitHub em 24/12/2026.
- LICENSE MIT presente (copyright 2026 Diego Vieira de Souza).
- Nenhum segredo encontrado no código-fonte ou nos workflows.

## 4. Correção dos workflows (commit `a914966`)

### Causa raiz das falhas anteriores

As execuções de CI falhavam porque as propriedades `health-*` do serviço
`postgres` estavam declaradas como **propriedades top-level inválidas** no
schema do GitHub Actions. A correção moveu essas propriedades para o bloco
`options` do serviço.

### Workflows corrigidos

- `.github/workflows/ci-backend.yml`
- `.github/workflows/e2e.yml` (mesma correção de saúde do serviço `postgres`)

### Commit realizado

- `a914966` — `fix: ci-workflows - corrigir propriedades health-check inválidas no serviço postgres`
- Push concluído; `origin/master` sincronizado.

## 5. Resultados efetivamente comprovados (GitHub Actions)

| Workflow | Run | Commit | Data | Status |
|----------|-----|--------|------|--------|
| CI Backend | #2 | `a914966` | 24/12/2026 | ✅ SUCCESS |
| CI Frontend | #2 | `a914966` | 24/12/2026 | ✅ SUCCESS |
| E2E Tests | #1 | `d5ad165` | 22/12/2026 | ❌ FAILURE |

## 6. Pendências de homologação

- [ ] **E2E não executado após a correção** — o único run de E2E (#1) é de
      22/12/2026, sobre o commit `d5ad165`, **anterior** ao fix `a914966`.
      Nova execução via `workflow_dispatch` é necessária para validar o
      workflow E2E com a configuração corrigida.
- [ ] Classificar oficialmente como **PUBLICADO E VALIDADO** apenas após a
      aprovação dos três workflows (Frontend, Backend, E2E).

## 7. Pendências de segurança backend

- Divergência de tratamento de URL vazia entre frontend e backend mantida
  deliberadamente (D-011): frontend aceita `DRAFT`, backend rejeita como
  `INVALID_URL`. Backend **não corrigido** — decisão do usuário.
- Token em `sessionStorage` com risco de XSS assumido e mitigação
  "nunca expor o token" (não alterar sem nova decisão).

## 8. Alterações locais consolidadas (limpeza de imports)

Working tree no momento da transferência — apenas limpeza, sem mudança de
comportamento:

| Arquivo | Alteração | Status |
|---------|-----------|--------|
| `frontend/e2e/E2E-01-editor-acesso.spec.ts` | Removido import `graphConnection` | modificado |
| `frontend/playwright.config.ts` | Removido import `FRONTEND_PORT` | modificado |
| `docs/checkpoints/002-checkpoint-publicacao-oficial.md` | Este arquivo | novo (untracked) |

## 9. Substituição do executor (D-015)

- **Data**: 2026-12-28
- **Decisão**: o proprietário determinou que o desenvolvimento do Forja Fluxo
  continuará utilizando o **Dot** como executor, em substituição ao
  **OpenCode**.
- **Racional**: transferência de executor para continuidade do desenvolvimento.
- **Consequências**: todo o trabalho legítimo deve ser consolidado e publicado
  antes da transferência — condição atendida (repositório PUBLIC, `master`
  sincronizada, correções de CI pushadas).

## 10. Ponto exato de retomada pelo Dot

1. Branch `master`, HEAD `a914966`, sincronizada com `origin/master`.
2. CI Backend ✅ e CI Frontend ✅ executados com sucesso sobre `a914966`.
3. **Primeira ação pendente**: disparar nova execução do E2E
   (`workflow_dispatch` em `e2e.yml`) para validar a correção de saúde do
   serviço `postgres`.
4. Em seguida: verificar os três workflows aprovados e, se aprovados,
   classificar como PUBLICADO E VALIDADO.
5. Trabalho funcional restante: Prompt 16 (engine de execução), após
   liberação da aprovação de publicação.

## 11. Restrições e autorizações vigentes

- **Porta 5432 é inviolável** (PostgreSQL nativo do Windows) — backend usa 5433.
- Não persistir `FLOWFORGE_JWT_SECRET`, credenciais ou connection strings.
- Não inventar fatos: usar apenas dados documentados.
- Identificadores técnicos preservados (`com.flowforge.*`, `FLOWFORGE_*`,
  claims JWT) apesar da marca pública **Forja Fluxo**.
- Deploy não é consequência automática de commit/push — exige autorização.
- Push e operações remotas de maior risco exigem autorização explícita.

## 12. Evidências de segurança

- ✅ Repositório PUBLIC confirmado
- ✅ Nenhum segredo encontrado no código-fonte ou workflows
- ✅ Senhas `flowforge_dev` são defaults de desenvolvimento do PostgreSQL
- ✅ Configurações do serviço `postgres` agora com sintaxe válida do GitHub Actions

## 13. Atualização de continuidade — 30/12/2026 (Prompt 15.4.8)

As seções 1–12 registram o estado histórico de transferência em 28/12/2026. Não devem ser interpretadas como HEAD, contagem, working tree ou pendências atuais. O arquivo foi publicado no commit `1b027c6a60ec7cbe13a507de45f00526641c2d0f`, após o commit `97204bc8c3989dc267bf848118a402c09a302ed0` de limpeza de imports. Na base desta auditoria: 31 commits, repositório público, branch master.

Os três workflows foram efetivamente aprovados sobre `1b027c6a60ec7cbe13a507de45f00526641c2d0f`: [Backend 52865870542](https://github.com/diegovieiradv/forjafluxo/actions/runs/52865870542) (179 testes), [Frontend 52865870524](https://github.com/diegovieiradv/forjafluxo/actions/runs/52865870524) (150 testes) e [E2E 52875117197](https://github.com/diegovieiradv/forjafluxo/actions/runs/52875117197) (12 testes, `workflow_dispatch`). A pendência histórica de reexecução E2E da seção 6 foi resolvida com sucesso. A nova auditoria de segurança identificou pendências de dependências e a homologação definitiva permanece bloqueada; evidências e riscos no [registro canônico da memória](../memory/PROJECT_MEMORY.md#prompt-1548--homologação-técnica-e-segurança-30122026-brt). Nenhum Prompt 16, deploy ou checkpoint 003 realizado. Progresso funcional permanece 15/26 (57,69%).
