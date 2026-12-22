# Forja Fluxo — Frontend

Frontend do **Forja Fluxo** em [Next.js](https://nextjs.org) (App Router, React, TypeScript, Tailwind CSS).

A documentação detalhada (identidade visual, App Shell, autenticação, API client, CRUD de workflows, dashboard, **editor visual — nodes, conexões, painel de configuração e persistência do grafo**, limitações e dívidas) está em [`../docs/frontend.md`](../docs/frontend.md).

## Setup

Copie o template de ambiente e ajuste o endpoint da API:

```bash
cp .env.example .env.local
```

`NEXT_PUBLIC_API_URL` é **obrigatória e não tem default** (ex.: `http://localhost:8080`).
Sem ela a aplicação falha com erro explícito — URL errada é bug de configuração.

```bash
npm install
npm run dev        # http://localhost:3000
```

## Scripts

| Script | Comando | Descrição |
|---|---|---|
| Desenvolvimento | `npm run dev` | Servidor de desenvolvimento |
| Build de produção | `npm run build` | `next build` |
| Start | `npm start` | Sobe o build de produção |
| Lint | `npm run lint` | `eslint` |
| Type-check | `npx tsc --noEmit` | Checagem de tipos sem emitir arquivos |
| Testes | `npm test` | `vitest run` |

## Testes

Testes unitários com **Vitest** (`vitest.config.mts`):

- `environment: "jsdom"`, `setupFiles: ["./vitest.setup.ts"]`, `globals: true`,
  alias `@/*` igual ao `tsconfig`
- `NEXT_PUBLIC_API_URL` injetada nos testes — **nenhuma chamada real de rede**
- Escopo: `lib/**/*.test.ts` (`client`, `errors`, `token`, `date`) +
  `components/**/*.test.tsx`:
  - `flow-rules.test.ts` — 27 testes (regras do editor)
  - `flow-rules-config.test.ts` — 33 testes (configuração e validação local)
  - `graph-persistence.test.ts` — 16 testes (serialização do grafo)
  - `flow-validation.test.tsx` — 37 testes **de unidade** da validação do
    workflow (seção, badges, hook `useWorkflowValidation`, "Ver nó")
- Total: **150 testes** (27 + 33 + 16 + 37 + 37)

```bash
npm test         # roda uma vez (CI)
npx vitest       # modo watch, localmente
```

## Testes E2E

Suíte completa com **12 specs Playwright** (homologação em 14/12/2026):

- `E2E-01` — Acesso ao editor
- `E2E-02` — Validação inválida
- `E2E-03` — Validação válida
- `E2E-04` — Aviso múltiplos gatilhos
- `E2E-05` — Badges de erro
- `E2E-06` — Ver nó
- `E2E-07` — Validação sem salvar
- `E2E-08` — Invalidação
- `E2E-09` — Concorrência
- `E2E-10` — Falha de comunicação
- `E2E-11` — Regressão do editor
- `E2E-12` — Acessibilidade (UI/UX)

```bash
# Requer backend + frontend no ar
npx playwright test
```

## Editor Visual (Prompt 11 + 12 + 13 + 14)

Rota `/workflows/[id]/editor`, aberta pela ação **Abrir editor** em `/workflows/[id]`:

- **nodes e conexões**: 4 tipos visuais (Gatilho Manual, Gatilho Webhook, Requisição HTTP, Condição — blocos visuais, sem disparo/endpoint/chamada real/condição executável), biblioteca funcional por botão acessível (`aria-label` "Adicionar …", sem drag-and-drop e sem adição automática), regras locais de conexão (sem self-loop, sem duplicidade, sem conexão entrando em gatilho; ids de aresta em `crypto.randomUUID()`, com duplicidade rejeitada pelos campos) e remoção pelo botão **Remover** ou tecla `Delete`, com foco devolvido ao canvas e anúncio via `aria-live`;
- biblioteca: drawer abaixo de `lg` (Escape, backdrop, foco de volta ao toggle) e coluna estática em `≥ lg`;
- **painel de configuração** ("Configuração do nó", Prompt 13): coluna estática à direita em `≥ lg` e drawer **exclusivo** com o da biblioteca abaixo de `lg`; formulário por tipo (Manual: nome/descrição; Webhook: + método; HTTP: URL, método, headers chave/valor e timeout; Condição: campo, operador PT-BR e valor) com **validação local por campo** no blur — os patches são aplicados no estado do editor e **persistidos com o Salvar**;
- cabeçalho próprio (voltar, **Salvar** e toggles da biblioteca e do painel) e estados de loading / erro / 404 uniforme;
- workspace montado só no browser via `dynamic(..., { ssr: false })`.

**Persistência do grafo (Prompt 14)**: ao abrir a rota a página carrega o workflow, resolve a **versão DRAFT** mais recente (criando uma nova se não houver DRAFT aberto) e hidrata o canvas pelo **GET do grafo** (`/api/workflows/{workflowId}/versions/{versionId}/graph`). O botão **Salvar** no cabeçalho grava o grafo **inteiro** da versão (POST, replace); o estado "não salvo" é um **snapshot do conteúdo persistível** (selecionar um nó não conta), o navegador avisa em `beforeunload` com alterações pendentes e elementos que o editor não suporta (tipo de node desconhecido, conexão órfã) disparam **aviso + confirmação** antes do save. **Sem autosave**: sem clique em Salvar, recarregar a página descarta o que não foi gravado.

**Validação do workflow (Prompt 15)**: o editor exibe a seção **Validação**
(`WorkflowValidationSection`) com botão **Validar**, contagens de erros/avisos
separadas, lista de problemas com botão **"Ver nó"** (centraliza e seleciona o
node) e **badges por nó** (`NodeValidationBadge`). A validação roda no backend
(`WorkflowValidationService`, endpoint `/validate`). O **engine de execução**
e **publicação/ativação** ainda não existem (próximos prompts).
