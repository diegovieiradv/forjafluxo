# FlowForge — Frontend

Frontend do **FlowForge** em [Next.js](https://nextjs.org) (App Router, React, TypeScript, Tailwind CSS).

A documentação detalhada (identidade visual, App Shell, autenticação, API client, CRUD de
workflows, dashboard, **editor visual — nodes, conexões e painel de configuração**,
limitações e dívidas) está em [`../docs/frontend.md`](../docs/frontend.md).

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

- `environment: "node"`, alias `@/*` igual ao `tsconfig.json`
- `NEXT_PUBLIC_API_URL` injetada nos testes — **nenhuma chamada real de rede**
- Escopo: `lib/**/*.test.ts` (`client`, `errors`, `token`, `date`) +
  `components/editor/flow-rules.test.ts` (regras de nodes/conexões) +
  `components/editor/flow-rules-config.test.ts` (configuração e validação local
  dos nodes)
- Total: **97 testes** (37 anteriores + 27 do Prompt 12 + 33 do Prompt 13)

```bash
npm test         # roda uma vez (CI)
npx vitest       # modo watch, localmente
```

## Editor visual (Prompt 11 + 12 + 13)

Rota `/workflows/[id]/editor`, aberta pela ação **Abrir editor** em `/workflows/[id]`:

- **nodes e conexões em memória**: 4 tipos visuais (Gatilho Manual, Gatilho
  Webhook, Requisição HTTP, Condição — blocos visuais, sem disparo/endpoint/
  chamada real/condição executável), biblioteca funcional por botão acessível
  (`aria-label` "Adicionar …", sem drag-and-drop e sem adição automática),
  regras locais de conexão (sem self-loop, sem duplicidade, sem conexão entrando
  em gatilho, ids de edge determinísticos) e remoção pelo botão **Remover** ou
  tecla `Delete`, com foco devolvido ao canvas e anúncio via `aria-live`;
- biblioteca: drawer abaixo de `lg` (Escape, backdrop, foco de volta ao toggle)
  e coluna estática em `≥ lg`;
- **painel de configuração** ("Configuração do nó", Prompt 13): coluna estática
  à direita em `≥ lg` e drawer **exclusivo** com o da biblioteca abaixo de `lg`;
  formulário por tipo (Manual: nome/descrição; Webhook: + método; HTTP: URL,
  método, headers chave/valor e timeout; Condição: campo, operador PT-BR e
  valor) com **validação local por campo** no blur — **em memória**, sem botão
  de salvar;
- cabeçalho próprio (voltar + toggles da biblioteca e do painel) e estados de
  loading / erro / 404 uniforme;
- workspace montado só no browser via `dynamic(..., { ssr: false })`.

**Sem persistência**: o estado vive **apenas em memória** (`useNodesState`/
`useEdgesState`) — ao recarregar a página o canvas e as configurações voltam
vazios e o aviso "Alterações nesta etapa não são salvas." permanece visível.
**Ainda não existem** (próximos prompts): persistência do grafo, validação
completa do workflow, engine de execução e publicação/ativação.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
