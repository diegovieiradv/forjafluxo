# Frontend Architecture — FlowForge

Documentação da interface base (**Prompt 9/26**), da integração com a API —
autenticação, CRUD de workflows e dashboard com dados reais (**Prompt 10/26**) —
da **base do editor visual** (**Prompt 11/26**) e dos **nodes e conexões do
editor** (**Prompt 12/26**).

## Visão Geral

- **Framework**: Next.js 16.3.5 (App Router, Turbopack)
- **React**: 19.2.8
- **CSS**: Tailwind CSS 4 (tokens via `@theme inline`)
- **TypeScript**: 5.9.3
- **Lint**: ESLint 9 + eslint-config-next 16.3.5
- **Ícones**: lucide-react 1.48.0
- **Canvas do editor**: @xyflow/react ^12.12 (React Flow)

## Identidade Visual (Tokens)

Tema escuro **fixo** (sem `prefers-color-scheme`). Definidos em `globals.css` como variáveis CSS e expostos ao Tailwind 4 via `@theme inline`.

### Superfícies
| Token | Valor | Uso |
|-------|-------|-----|
| `--background` | `#08080c` | Fundo principal |
| `--surface` | `#111118` | Cards, painéis |
| `--surface-raised` | `#1a1a24` | Elementos elevados |
| `--border` | `#2a2a3a` | Bordas decorativas |

### Texto
| Token | Valor | Contraste (AAA) |
|-------|-------|-----------------|
| `--text-primary` | `#e8e8f0` | 16.41:1 sobre background |
| `--text-secondary` | `#9898b0` | 7.10:1 sobre background |
| `--text-muted` | `#82829c` | 4.62:1 sobre surface-raised (AA) |

### Marca / Estados
| Token | Valor | Uso |
|-------|-------|-----|
| `--accent` | `#00d4aa` | Cor primária (botões, links ativos, foco) |
| `--accent-hover` | `#00eabb` | Hover de accent |
| `--accent-dim` | `rgba(0,212,170,0.14)` | Background de estado ativo |
| `--success` | `#22c55e` | Sucesso |
| `--warning` | `#f59e0b` | Aviso |
| `--error` | `#ef4444` | Erro |
| `--focus` | `rgba(0,212,170,0.55)` | Outline de foco visível |
| `--disabled` | `#3a3a4a` | Estado desabilitado (isento WCAG 1.4.3) |

### Utilitários Tailwind gerados
```
bg-background, bg-surface, bg-surface-raised, border-border
text-foreground, text-foreground-secondary, text-foreground-muted
bg-accent, text-accent, border-accent, bg-accent-hover, bg-accent-dim
text-success, text-warning, text-error, bg-disabled, text-disabled
```

### Contraste verificado (WCAG 2.1)
- accent sobre background: **10.47:1 (AAA)**
- text-primary sobre background: **16.41:1 (AAA)**
- text-secondary sobre background: **7.10:1 (AAA)**
- text-muted sobre surface-raised: **4.62:1 (AA)**
- Focus ring sobre background: **3.69:1 (AA)**

## App Shell

Estrutura de layout em `app/(app)/layout.tsx`:

```
<ShellProvider>
  <SkipLink />
  <div class="flex min-h-screen">
    <Sidebar />
    <div class="flex min-w-0 flex-1 flex-col">
      <Topbar />
      <main id="conteudo" class="flex-1">
        <RouteGuard>{children}</RouteGuard>
      </main>
    </div>
  </div>
</ShellProvider>
```

### Responsabilidades
- **Server Component** por padrão
- Client Components do shell: `Sidebar`, `MenuToggle`, `ShellProvider` e `RouteGuard`
- `ShellProvider` compartilha estado do drawer mobile via Context
- `RouteGuard` (client) trava o conteúdo privado até `status === "authenticated"`
- O **container de largura** (`max-w-6xl`) não mora mais neste layout: ele ficou em
  `app/(app)/(pages)/layout.tsx` (route group). Assim o **editor**, que ocupa a
  largura total, existe como irmão desse grupo dentro de `(app)` e herda shell +
  `RouteGuard` sem herdar o container. Route groups não aparecem na URL — as rotas
  continuam exatamente as mesmas.

## Sidebar (`components/app/sidebar.tsx`)

Navegação lateral com 5 áreas fixas:
1. Dashboard (`/dashboard`)
2. Workflows (`/workflows`)
3. Execuções (`/executions`)
4. Credenciais (`/credentials`)
5. Configurações (`/settings`)

### Comportamento Responsivo
| Breakpoint | Largura | Labels | Tipo |
|------------|---------|--------|------|
| `< md` (mobile) | `w-64` (256px) | Visíveis | Drawer fixo (translate + backdrop) |
| `md` (tablet) | `w-16` (64px) | `sr-only` (apenas leitores) | Coluna de ícones |
| `≥ lg` (desktop) | `w-60` (240px) | Visíveis | Coluna larga |

### Acessibilidade
- `aria-current="page"` no item ativo
- `aria-label` nos links
- Fechamento automático ao navegar (`useEffect` com `pathname`)
- Escape fecha drawer e devolve foco ao `#menu-toggle`
- Body scroll lock no mobile enquanto drawer aberto
- Resize para `≥ md` fecha drawer automaticamente

## Topbar (`components/app/topbar.tsx`)

Barra superior fixa (`sticky top-0 z-20 h-16`).

| Viewport | Conteúdo |
|----------|----------|
| Mobile (`< md`) | `MenuToggle` + marca "FlowForge" + `UserMenu` |
| Desktop (`≥ md`) | `MenuToggle` + `UserMenu` (marca fica na Sidebar) |

`UserMenu` (`components/app/user-menu.tsx`, Client) mostra o e-mail do usuário
autenticado e o **sair** (descarta o token localmente).

## Componentes Fundamentais (`components/ui/`)

| Componente | Props Principais | Descrição |
|------------|------------------|-----------|
| `Button` | `variant: primary\|secondary\|ghost\|destructive`, `size: sm\|md` | Botão base; `buttonVariants()` expõe classes para `<Link>` |
| `Card` | `className` | Painel de superfície sem padding interno |
| `Badge` | `tone: accent\|success\|warning\|error\|neutral` | Selos de status |
| `EmptyState` | `title`, `description`, `icon?` | Estado vazio/placeholder honesto |
| `PageHeader` | `title`, `description` | Cabeçalho padrão das páginas internas |
| `Dialog` | `title`, `onClose`, `footer`, `busy?` | Modal acessível (foco, Escape, backdrop) — usado por criação/edição e exclusão |

## Autenticação (Prompt 10)

Telas e sessão conectadas ao backend (`/api/auth/*`). **Nenhuma autenticação falsa.**

| Peça | Arquivo | Papel |
|---|---|---|
| `/login` | `app/login/page.tsx` | e-mail + senha → `POST /api/auth/login` |
| `/register` | `app/register/page.tsx` | `POST /api/auth/register` (não autentica: o backend não emite token) |
| Logout | `components/app/user-menu.tsx` | descarta o token localmente (backend stateless, sem endpoint) |
| `AuthProvider` | `components/auth/auth-provider.tsx` | contexto de sessão (`status` + `user`), montado no `app/layout.tsx` |
| `RouteGuard` | `components/auth/route-guard.tsx` | protege todo o grupo `(app)` |
| `AuthField` | `components/auth/auth-field.tsx` | campo de formulário com label/erro acessível |

- **Bootstrap**: no mount, `AuthProvider` lê o token; sem token → `unauthenticated`;
  com token → `GET /api/auth/me`. Sucesso → `authenticated`; `4xx` → apaga o token;
  **falha de rede (`status 0`) mantém o token** (não destrói sessão boa por queda).
- **Token em `sessionStorage`** (`lib/auth/token.ts`, chave `flowforge.token`) —
  trade-off documentado no próprio arquivo:
  - escopo **por aba** e expira ao fechar o navegador (não persiste credencial em máquina compartilhada);
  - **imune a CSRF por construção** (não é cookie, não é enviado em requisições cross-site);
  - **não protege contra XSS** — risco assumido nesta fase, mitigado nunca expondo o token
    (nem contexto React, nem DOM, nem log, nem URL);
  - sem `refresh token`; logout é puramente client-side. `localStorage` e cookie httpOnly
    via BFF foram **rejeitados** para o MVP.
- **Handler global de 401**: registrado **uma única vez** pelo `AuthProvider`
  (`setUnauthorizedHandler` em `lib/api/client.ts`); qualquer resposta `401` limpa o
  token e transiciona para `unauthenticated`. Anulado no unmount do provider.
- **Rotas protegidas**: `RouteGuard` envolve o conteúdo do layout `(app)`.
  `initializing` → loader; `unauthenticated` → loader + **um** `router.replace("/login")`
  (sem loop nem spam); `authenticated` → renderiza. Anti-flash: nada privado é
  desenhado antes do `authenticated`.
- **Redirect inverso**: `/login` e `/register` enviam quem já está autenticado
  para `/dashboard`. Após o cadastro, o registro redireciona para
  `/login?registered=1` e o login exibe o aviso lendo `window.location.search`.

## API client (`lib/api/`)

- **`client.ts`** — único ponto de `fetch`. Toda chamada passa por `apiRequest<T>`:
  monta `Authorization: Bearer` (o token nunca aparece em URL, log ou mensagem de erro).
- **`NEXT_PUBLIC_API_URL` é obrigatória e não tem default**: `resolveApiBaseUrl()`
  lança erro claro se ausente (URL errada é bug de configuração, não silenciado).
  Template em `frontend/.env.example`.
- **`errors.ts`** — `ApiError { status, error, message }` + `parseApiError`:
  - o **status HTTP é a fonte de verdade**; o envelope `{status, error, message}`
    do backend só contribui com `error`/`message`;
  - body que não é o envelope (HTML de proxy, texto vazio) cai em mensagem
    amigável PT-BR — **nunca** expõe `Error.message` cru nem stack trace;
  - **`status === 0`** = falha de rede (a requisição nem chegou ao servidor);
  - `toFriendlyError(error)` é a única porta de saída para mensagens exibidas.
- **Parsing**: `204` / body vazio → `undefined`; JSON 2xx → objeto tipado;
  `!ok` → `ApiError` (e `401` dispara o handler global antes de lançar).
- **`endpoints.ts`** — funções tipadas dos **contratos reais** auditados no Java.
  As telas nunca montam URL nem body: só chamam `register`, `login`, `fetchMe`,
  `listWorkflows`, `getWorkflow`, `createWorkflow`, `updateWorkflow`, `deleteWorkflow`.

## Workflows — CRUD conectado (Prompt 10)

| Ação | Rota/UI | Comportamento |
|---|---|---|
| Listagem | `/workflows` | paginada (`PAGE_SIZE = 20`), `page`/`size` com **clamp** no client (`page ≥ 0`, `1 ≤ size ≤ 100`) |
| Criação | diálogo em `/workflows` e `/dashboard` | `POST` → aviso `role="status"` + reload |
| Detalhe | `/workflows/[id]` | `GET /{id}`; **404** vira estado "não encontrado" |
| Edição | mesmo diálogo (modo edição) | `PUT` (substituição de `name`/`description`) |
| Exclusão | `DeleteWorkflowDialog` | **diálogo acessível**, sem `window.confirm()` |

- **404 uniforme (anti-enumeração)**: id inexistente e id de outro usuário produzem
  o mesmo `404`. A UI só diz "não encontrado" — nunca afirma existência/posse.
  Na lista, `404` durante a exclusão fecha o diálogo e recarrega
  ("Workflow não encontrado. A lista foi atualizada.").
- **409**: exclusão de workflow com execuções → mensagem específica
  ("Este workflow possui execuções e não pode ser excluído.") e o diálogo **continua aberto**.
- **Estados**: `loading` (spinner + `aria-live`), `empty` (`EmptyState` + CTA),
  `error` (`role="alert"` + "Tentar novamente"), `success` (aviso `role="status"`).
  Toda busca é abortada no cleanup (`AbortController`); `AbortError` não é tratado como falha.
- **Datas**: `lib/utils/date.ts` formata ISO → `dd/mm/aaaa, hh:mm` em `pt-BR`
  no fuso **local** do navegador (sem conversão manual para UTC).
- **Paginação**: `Anterior`/`Próxima` desabilitados nos limites; se a página corrente
  ficar vazia com `totalElements > 0` (ex.: excluir o último item da última página),
  a UI **volta uma página** em vez de travar num conteúdo vazio.

## Dashboard (Prompt 10)

`app/(app)/(pages)/dashboard/page.tsx` — **Client Component com dados reais**:

- **Total real** via `totalElements` do payload paginado — **nunca** derivado de
  `content.length` (independe do tamanho da página).
- **Recentes**: primeira página (`page=0`, `PREVIEW_SIZE = 5`), ordenados pelo
  backend `updatedAt DESC, id ASC` (`WorkflowController.LIST_SORT` — o `sort` do
  cliente é ignorado), portanto é realmente "última atualização".
- **AUSÊNCIA INTENCIONAL de métricas agregadas**: o backend não expõe contagens
  por status nem histórico de execuções neste contrato, então **não há** cards de
  métricas. Nenhum número é inventado no front.
- Mesmos estados da listagem (loading/empty/error/retry) + CTA de criação.

## Editor visual — base (Prompt 11)

Rota `/workflows/[id]/editor`, aberta pela ação **Abrir editor** em
`/workflows/[id]`. Esta etapa entregou **apenas a fundação**: o canvas existe e o
workflow é carregado, mas nenhum nó ou aresta era modelado.

> **Estado atual**: a fundação do Prompt 11 continua sendo a base da rota, mas o
> canvas vazio e a biblioteca-placeholder descritos abaixo **deram lugar à camada
> interativa do Prompt 12** (seção seguinte). Mantém-se aqui o histórico — o que
> cada peça nasceu para fazer — e a seção seguinte descreve o estado vigente.

| Peça | Arquivo | Papel (na fundação) |
|---|---|---|
| Rota | `app/(app)/workflows/[id]/editor/page.tsx` | Client: carrega o workflow (`GET /{id}`) com loading/erro/404/retry e monta o workspace via `dynamic(..., { ssr: false })` |
| `EditorHeader` | `components/editor/editor-header.tsx` | eyebrow "Editor", título/descrição, **Voltar** e toggle da biblioteca (`aria-expanded`/`aria-controls`) |
| `EditorWorkspace` | `components/editor/editor-workspace.tsx` | biblioteca de nós + canvas lado a lado |
| `EditorCanvas` | `components/editor/editor-canvas.tsx` | `ReactFlow` com `nodes = []`/`edges = []`, `fitView`, `Background` (dots) e `Controls` (labels PT-BR) |
| `NodeLibrary` | `components/editor/node-library.tsx` | **placeholder** — drawer `< lg` (Escape, backdrop e foco devolvido ao toggle) e coluna estática de 280px em `≥ lg` |

- **Canvas vazio por design (Prompt 11)**: os literais `[]` ficavam fora do
  render — um literal `[]` novo a cada render faria o React Flow ressincronizar
  o store infinitamente. Hoje o estado vive em `useNodesState`/`useEdgesState`
  (Prompt 12); `fitView` continua seguro sem nós (`fitViewport` retorna cedo
  com conjunto vazio).
- **Sem gráfico persistido (continua verdadeiro)**: o editor só lê
  `name`/`description` do workflow para o cabeçalho; nós, edges e conexões
  existem **apenas em memória** (Prompt 12), enquanto **configuração,
  persistência, validação completa e engine** seguem para os próximos prompts.
- **Biblioteca honesta**: no Prompt 11 nenhum nó de exemplo era exibido — o
  placeholder dizia que a paleta de componentes ainda não existia; no Prompt 12
  os 4 tipos viraram botões funcionais (ver seção seguinte).

## Editor visual — nodes e conexões (Prompt 12)

Continuação direta da fundação: o editor em `/workflows/[id]/editor` ganhou a
**primeira camada interativa** — nodes e conexões — **exclusivamente em
memória**. Os quatro tipos são **blocos visuais**: não há disparo manual,
endpoint webhook, chamada HTTP real, condição executável, configuração nem
credenciais.

### Catálogo de nodes (`flow-node-types.ts`)

| Tipo (rótulo PT-BR) | `node.type` estável | Categoria | Handle(s) |
|---|---|---|---|
| Gatilho Manual | `manualTrigger` | `trigger` | apenas saída (`out`) |
| Gatilho Webhook | `webhookTrigger` | `trigger` | apenas saída (`out`) |
| Requisição HTTP | `httpRequest` | `action` | entrada (`in`) + saída (`out`) |
| Condição | `condition` | `logic` | entrada (`in`) + saída (`out`) |

- `node.type` é o **id estável** gravado no grafo — nunca deve ser renomeado
  depois que um workflow passar a referenciá-lo.
- **Regra de handles**: gatilhos (`trigger`) expõem **apenas saída**; HTTP e
  condição expõem **entrada + saída**. Os handles são as constantes
  `HANDLE_IN = "in"` / `HANDLE_OUT = "out"`, gravados na aresta
  (`sourceHandle`/`targetHandle`) e comparados na validação de conexão.
- A distinção entre tipos **nunca depende só de cor**: sempre há **ícone +
  rótulo de texto** (cor é pista secundária) e a aresta selecionada ganha
  **espessura além da cor**.
- `condition` tem **uma** saída (`out`): os branches true/false só chegam numa
  etapa posterior (Prompt 15+), então a semântica de bifurcação não é
  representada aqui.

### Biblioteca funcional (`node-library.tsx`)

- Os 4 tipos são **botões acessíveis por teclado** com `aria-label`
  `Adicionar <tipo>` (ex.: "Adicionar Gatilho Manual") e alvos ≥ 44px.
- Clicar adiciona o node ao canvas na próxima vaga da grade (`nextNodePosition`),
  já selecionado.
- **Sem drag-and-drop** da biblioteca e **sem adição automática** ao abrir o
  editor.
- Comportamento do Prompt 11 preservado: **drawer em telas `< lg`** (Escape,
  backdrop, foco devolvido ao toggle) e **coluna estática em `≥ lg`**.

### Regras locais de conexão (`flow-rules.ts` — funções puras)

Aplicadas em `isValidConnection` (feedback durante o gesto) e em `onConnect`
(confirmação):

1. **Sem self-loop** — um nó não conecta a ele mesmo.
2. **Sem conexão duplicada** — comparada pelos **campos** (source/target +
   handles), nunca pelo id da aresta.
3. **Sem conexão entrando em gatilho** — gatilhos não recebem conexões de
   entrada.
4. **Nós de origem/destino precisam existir** no canvas.
5. **Tipo desconhecido é rejeitado** — guard `Object.hasOwn(FLOW_NODE_CATALOG,
   …)` (narrowing em runtime, sem cast; cobre chaves herdadas de
   `Object.prototype`).
6. **Matriz de compatibilidade** (`CONNECTION_COMPATIBILITY`) — gatilhos só
   conectam a `httpRequest`/`condition`; ausência no mapa rejeita.
7. **IDs de edge únicos e determinísticos** — `createEdgeId` monta
   `e_{source}_{sourceHandle}_{target}_{targetHandle}`; o mesmo par origem/
   destino gera sempre o mesmo id.

A recusa durante o gesto vira **texto PT-BR** no fim da conexão (`onConnectEnd`).

### Remoção

- Botão **"Remover"** explícito na barra do workspace — **desabilitado sem
  seleção**.
- Tecla **`Delete`** com o foco no canvas (`deleteKeyCode={["Delete"]}`;
  `Backspace` fica livre para texto).
- Ao remover, as **edges incidentes são apagadas junto** (nos dois sentidos) e o
  **foco volta para o canvas**, com anúncio via `role="status"`/`aria-live`
  (`describeRemoval`, contado **por ação** do usuário — ex.: "Nó removido (1
  conexão removida)").

### Estado em memória (sem persistência)

- Estado gerido por `useNodesState`/`useEdgesState` do XYFlow — **nada** vai para
  `localStorage`/`sessionStorage`, **não há autosave** e **nenhuma graph API**.
- Ao **recarregar a página o canvas volta vazio** (`createInitialGraph`).
- O aviso **"Alterações nesta etapa não são salvas."** fica visível na barra do
  workspace (`role="status"`, `aria-live="polite"`).
- Red-bridge: os testes cobrem explicitamente a **ausência** de persistência e
  de rede no editor.

### Arquivos desta etapa

| Arquivo | Papel |
|---|---|
| `flow-node-types.ts` | catálogo dos 4 tipos, handles, gatilhos e matriz de compatibilidade |
| `flow-rules.ts` | funções puras: `createNode` (id via `crypto.randomUUID`), `nextNodePosition`, `createEdgeId`, `validateConnection`, `removeElements`, `describeRemoval`, `createInitialGraph` |
| `flow-rules.test.ts` | 27 testes das regras (Node puro, sem React/DOM) |
| `node-components.tsx` | componentes de node (ícone + texto) e mapa `nodeTypes` |

Modificados: `editor-canvas.tsx` (`nodeTypes`, `isValidConnection`,
`deleteKeyCode`), `editor-workspace.tsx` (`useNodesState`/`useEdgesState`,
`onConnect`, botão **Remover**, aviso de não salvas, foco/announce após
remoção), `node-library.tsx` (biblioteca funcional) e `editor-flow.css`
(estilos dos nodes + `focus-visible` próprio).

### Acessibilidade

- `aria-label` "Adicionar …" em cada botão da biblioteca;
  `aria-label="Canvas do editor de workflow"` no canvas.
- `role="status"`/`aria-live` para mensagens de remoção e para o aviso de
  alterações não salvas.
- `focus-visible` dos nodes: o reset da lib apaga o outline global, então o
  editor o redefine com **especificidade documentada no próprio CSS**.
- Distinção de nós por **ícone + texto** (nunca só cor); aresta selecionada
  destacada por espessura além da cor.

### Escopo que NÃO entra nesta etapa

Configuração de nodes, formulários, credenciais, persistência do grafo, graph
API, validação completa do workflow (Prompt 15), engine/execução e
publicação/ativação pelo editor. **O backend não foi alterado** e **nenhuma
migration nova** foi criada.

## Server vs Client Components (boundary)

O **JWT vive no `sessionStorage` do browser**, então toda chamada autenticada é
**client-side** — um Server Component não lê `window.sessionStorage` e não teria o token.
Os **layouts continuam Server Components**; só as telas que chamam a API viram
`"use client"`.

| Arquivo | Tipo | Justificativa |
|---------|------|---------------|
| `app/layout.tsx` | Server | Metadata, fontes, monta o `AuthProvider` |
| `app/page.tsx` | Server | Conteúdo estático, SEO |
| `app/(app)/layout.tsx` | Server | Composição do shell + `RouteGuard` |
| `app/(app)/(pages)/layout.tsx` | Server | Container de largura das páginas (o editor fica fora dele) |
| `app/login`, `app/register` | **Client** | formulário + `useAuth` + redirect |
| `app/(app)/(pages)/dashboard/page.tsx` | **Client** | busca autenticada + estado |
| `app/(app)/(pages)/workflows/page.tsx` | **Client** | busca paginada + diálogos |
| `app/(app)/(pages)/workflows/[id]/page.tsx` | **Client** | busca por id + mutações |
| `app/(app)/workflows/[id]/editor/page.tsx` | **Client** | busca por id + workspace montado com `ssr: false` |
| `app/(app)/(pages)/executions`, `/credentials`, `/settings` | Server | `EmptyState` estático (sem chamada) |
| `components/auth/*` | **Client** | contexto, efeitos, router |
| `components/workflows/*` | **Client** | diálogos com submit |
| `components/editor/*` | **Client** | canvas DOM (React Flow) + drawer da biblioteca |
| `components/app/shell-provider.tsx` | **Client** | Context + estado drawer |
| `components/app/sidebar.tsx` | **Client** | `usePathname`, `useEffect`, `ShellContext` |
| `components/app/menu-toggle.tsx` | **Client** | Interação + `ShellContext` |
| `components/app/user-menu.tsx` | **Client** | `useAuth` (logout) |
| `components/app/topbar.tsx` | Server | Apenas renderiza `MenuToggle`/`UserMenu` |
| `components/app/page-header.tsx` | Server | Sem estado |
| `components/ui/*` | Server | Componentes puros de apresentação |

> Regra: **"use client" apenas onde necessário**. Nenhum componente UI de apresentação usa `use client`.

## Credenciais (`/credentials`) — PLACEHOLDER

**Não é funcional.** A rota existe apenas como **placeholder estrutural** para o item
da Sidebar não cair em 404. `app/(app)/(pages)/credentials/page.tsx` renderiza um `EmptyState`
estático ("Gestão de credenciais em construção") **sem nenhuma chamada de API**,
sem formulário e sem armazenamento de segredo. A API de credenciais existe no schema
(tabela `credentials`) mas **não há endpoint no backend** nem consumo no front.

## Navegação e Rotas

| Rota | Descrição | Estado |
|------|-----------|--------|
| `/` | Landing page pública | Implementada |
| `/login` | Autenticação (e-mail + senha) | **Conectada à API** |
| `/register` | Cadastro | **Conectada à API** (não autentica; redireciona para `/login?registered=1`) |
| `/dashboard` | Visão geral com **dados reais** | **Conectada à API** — total via `totalElements` + recentes |
| `/workflows` | Lista paginada + criar/editar/excluir | **Conectada à API** (CRUD completo) |
| `/workflows/[id]` | Detalhe do workflow (ação **Abrir editor**) | **Conectada à API** (404/409 tratados) |
| `/workflows/[id]/editor` | Editor visual (nodes + conexões) | **Implementada** — canvas XYFlow com os 4 tipos de node e conexões **em memória** (sem persistência: recarregar zera) |
| `/executions` | Histórico | **Placeholder** — `EmptyState` (backend não expõe API de execuções) |
| `/credentials` | Gestão de segredos | **Placeholder estrutural** — `EmptyState`, sem chamada de API (ver seção “Credenciais”) |
| `/settings` | Configurações | **Placeholder** — `EmptyState` |

- Todo o grupo `(app)` é protegido pelo `RouteGuard`: sem sessão → redirect para `/login`.
- **Dashboard, Workflows e detalhe não são placeholders**: exibem dados reais da API.
  As rotas ainda sem backend (`/executions`, `/credentials`, `/settings`) exibem
  `EmptyState` honesto — **sem dados simulados**.
- O **editor** (`/workflows/[id]/editor`) carrega o workflow real e agora modela
  **nodes e conexões em memória** (Prompt 12) — mas **não persiste** o grafo:
  recarregar a página volta ao canvas vazio e o aviso "Alterações nesta etapa
  não são salvas." permanece visível.

## Environment

`.env.example` (frontend):
```
NEXT_PUBLIC_API_URL=http://localhost:8080
```

- **`NEXT_PUBLIC_API_URL` é obrigatória e não tem default**: sem ela,
  `resolveApiBaseUrl()` lança erro explícito (URL errada precisa ser óbvia).
  Copie `.env.example` para `.env.local`.
- Apenas variáveis `NEXT_PUBLIC_*` são embutidas no bundle
- `.env` real **não** versionado (`.gitignore` já inclui `.env*`)
- Os testes (Vitest) injetam `NEXT_PUBLIC_API_URL=http://api.test` via `vitest.config.mts`
  — a URL **nunca é chamada de verdade** nos testes.

## Limitações Atuais

1. **Editor visual com nodes e conexões em memória** — canvas XYFlow com os 4
   tipos de node (gatilhos manual/webhook, requisição HTTP, condição),
   biblioteca funcional por botão, conexões validadas localmente e remoção por
   botão **Remover**/tecla `Delete` — **tudo apenas em memória** (sem
   `localStorage`/`sessionStorage`, sem autosave, sem graph API); recarregar a
   página zera o canvas. Ainda **não existem**: configuração de nodes,
   persistência do grafo, validação completa do workflow, engine de execução e
   publicação/ativação (próximos prompts); o CRUD segue cobrindo apenas
   `name`/`description`/`status`
2. **Sem histórico de execuções** — `/executions` é placeholder (o backend ainda não expõe API)
3. **Sem métricas agregadas no dashboard** — o backend não devolve contagens por status
   nem execuções, então o front **não inventa** números (só `totalElements` + recentes)
4. **Sem WebSocket/Realtime** — não há atualizações ao vivo
5. **Lighthouse autenticado não executado** — exige sessão válida + backend no ar
6. **Sem testes E2E formais** — validação visual feita via Playwright ad-hoc
7. **Validação visual apenas parcial (Prompt 12)** — confirmado **no navegador**:
   editor carregado, canvas inicialmente vazio, biblioteca com os 4 tipos,
   adição dos 4 nodes, seleção de node, botão **Remover** habilitado com
   seleção e aviso "Alterações nesta etapa não são salvas." visível. **Não
   observado em tela** (coberto por testes unitários + revisão de código):
   movimentação de nodes, criação de conexões pelo canvas, bloqueio visual de
   self-loop/duplicidade/entrada em gatilho, remoção de edges e nodes pela UI e
   responsividade

## Dívidas Técnicas Conhecidas

1. Sidebar mobile: z-index do drawer (z-40) vs Topbar (z-20) funciona, mas documentar
2. `EmptyState` aceita `ReactNode` para ícone — tipar como `LucideIcon` ou `React.ElementType` em próxima fase
3. `ShellProvider` não persiste estado entre reloads (intencional para Prompt 9)
4. **Token no browser**: o JWT vive em `sessionStorage` → risco de XSS assumido neste
   escopo (mitigação: nunca expor token em contexto/DOM/log/URL). Alternativas
   (cookie httpOnly via BFF) exigem proxy próprio, fora do escopo da fundação
5. **`isAbortError` duplicado em 5 lugares** — `lib/api/client.ts`,
   `(pages)/dashboard/page.tsx`, `(pages)/workflows/page.tsx`,
   `(pages)/workflows/[id]/page.tsx` e `workflows/[id]/editor/page.tsx`
6. **`AuthField` usado fora do domínio auth** — importado por
   `components/workflows/workflow-form-dialog.tsx`; extrair para um campo genérico
7. **Aviso pós-cadastro via `window.location.search`** (`/login?registered=1`) —
   lido no primeiro render para evitar mismatch de hidratação, mas é um canal
   de estado fora do router

## Validações Realizadas

### Prompt 12/26 (nodes + conexões do editor)

| Check | Comando | Resultado |
|-------|---------|-----------|
| Lint | `npm run lint` | ✅ exit 0 |
| TypeScript | `npx tsc --noEmit` | ✅ exit 0 |
| Testes unitários | `npm test` (Vitest) | ✅ 64 testes, 0 falhas |
| Build | `npm run build` | ✅ exit 0 |
| Revisão técnica (Reviewer) | — | ✅ APROVADO (0 BLOCKER / 0 MAJOR / 0 MINOR — 3 MINOR anteriores corrigidos) |
| Validação visual (Playwright) | — | ⏳ **PARCIAL** — **confirmado no navegador**: editor carregado, canvas inicialmente vazio, biblioteca com os 4 tipos, adição dos 4 nodes, seleção de node, botão **Remover** habilitado com seleção, aviso "Alterações nesta etapa não são salvas." visível. **Não verificado em navegador** (coberto por testes unitários + revisão de código): movimentação de nodes, criação de conexões pelo canvas, bloqueio visual de self-loop/duplicidade/entrada em gatilho, remoção de edges e nodes pela UI, responsividade |

### Prompt 11/26 (base do editor visual)

| Check | Comando | Resultado |
|-------|---------|-----------|
| Lint | `npm run lint` | ✅ exit 0 |
| TypeScript | `npx tsc --noEmit` | ✅ exit 0 |
| Testes unitários | `npm test` (Vitest) | ✅ 37 testes, 0 falhas |
| Build | `npm run build` | ✅ exit 0 |
| Revisão técnica (re-review) | — | ✅ APROVADO (4 correções MINOR aplicadas) |
| Validação visual (Playwright) | — | ⏳ pendente |

### Prompt 10/26 (autenticação + CRUD + dashboard)

| Check | Comando | Resultado |
|-------|---------|-----------|
| Lint | `npm run lint` | ✅ exit 0 |
| TypeScript | `npx tsc --noEmit` | ✅ exit 0 |
| Testes unitários | `npm test` (Vitest) | ✅ 37 testes, 0 falhas |
| Build | `npm run build` | ✅ exit 0 |
| Regressão Backend | `mvn test` | ✅ 102 testes, 0 falhas |

### Prompt 9/26 (App Shell)

| Check | Comando | Resultado |
|-------|---------|-----------|
| Lint | `npm run lint` | ✅ exit 0 |
| TypeScript | `npx tsc --noEmit` | ✅ exit 0 |
| Build | `npm run build` | ✅ exit 0 |
| Smoke HTTP | `curl /` | ✅ 200 |
| Visual Desktop | Playwright | ✅ 5/5 testes |
| Visual Tablet | Playwright | ✅ 1/1 testes |
| Visual Mobile | Playwright | ✅ 3/3 testes |
| Regressão Backend | `mvn test` | ✅ 102 testes, 0 falhas |

### Testes unitários (Vitest)

- Config: `frontend/vitest.config.mts` — `environment: "node"`, alias `@/*` igual ao tsconfig
  e `NEXT_PUBLIC_API_URL=http://api.test` injetada (nenhuma chamada real de rede).
- Escopo: `lib/**/*.test.ts` — `client.test.ts`, `errors.test.ts`, `token.test.ts`,
  `date.test.ts` — **e** `components/editor/flow-rules.test.ts` (regras do editor:
  ids únicos, criação, conexão válida, self-loop, duplicidade, gatilho sem
  entrada, remoção com edges incidentes nos dois sentidos, estado inicial vazio e
  red-bridge de ausência de persistência/rede).
- Total: **64 testes** (37 anteriores + 27 novos do Prompt 12).
- Comando: `npm test` (equivale a `vitest run`).

## Critérios de Aceite — Prompt 10/26

| Critério | Status |
|----------|--------|
| Login/registro/logout conectados à API real | ✅ |
| Bootstrap de sessão via `GET /api/auth/me` | ✅ |
| Token em `sessionStorage` com trade-off documentado | ✅ |
| Handler global único de 401 (logout lógico) | ✅ |
| Rotas do grupo `(app)` protegidas + redirects sem loop | ✅ |
| Cliente de API centralizado (`ApiError`, rede `0`, `204`) | ✅ |
| `NEXT_PUBLIC_API_URL` obrigatória, sem default hardcoded | ✅ |
| Listagem paginada com clamp de `page`/`size` | ✅ |
| Criar / ver / editar / excluir workflow pela UI | ✅ |
| Exclusão com diálogo acessível (sem `window.confirm`) | ✅ |
| 404 uniforme tratado (anti-enumeration) | ✅ |
| 409 (workflow com execuções) tratado | ✅ |
| Estados loading / empty / error / retry | ✅ |
| Datas em pt-BR | ✅ |
| Dashboard com total real via `totalElements` | ✅ |
| Dashboard sem métricas inventadas | ✅ |
| Nenhum placeholder apresentado como funcional | ✅ |
| Lint / tsc / 37 testes / build | ✅ |
| Regressão backend (102 testes) | ✅ |

## Critérios de Aceite — Prompt 9/26

| Critério | Status |
|----------|--------|
| App Shell com Sidebar + Topbar + conteúdo | ✅ |
| Sidebar responsiva (drawer mobile, ícones tablet, labels desktop) | ✅ |
| Active state visual no item de navegação | ✅ |
| Tema escuro fixo com tokens centralizados | ✅ |
| Contraste WCAG AA verificado | ✅ |
| Focus-visible global consistente | ✅ |
| Skip link acessível | ✅ |
| Server Components por padrão | ✅ |
| Client Components mínimos e justificados | ✅ |
| Nenhuma dependência desnecessária adicionada | ✅ (apenas `lucide-react`) |
| Nenhum dado falso / autenticação falsa | ✅ |
| Nenhuma URL de backend hardcoded no frontend | ✅ (usa `.env.example`) |
| Build de produção sem erros | ✅ |
| Regressão backend (102 testes) | ✅ |
| PostgreSQL na porta 5433 preservado | ✅ |
| RabbitMQ apenas infraestrutura | ✅ |