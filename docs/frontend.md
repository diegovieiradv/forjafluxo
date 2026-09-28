# Frontend Architecture — FlowForge

Documentação da interface base implementada no **Prompt 9/26**.

## Visão Geral

- **Framework**: Next.js 16.3.5 (App Router, Turbopack)
- **React**: 19.2.8
- **CSS**: Tailwind CSS 4 (tokens via `@theme inline`)
- **TypeScript**: 5.9.3
- **Lint**: ESLint 9 + eslint-config-next 16.3.5
- **Ícones**: lucide-react 1.48.0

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
        <Container>{children}</Container>
      </main>
    </div>
  </div>
</ShellProvider>
```

### Responsabilidades
- **Server Component** por padrão
- Apenas `Sidebar`, `MenuToggle` e `ShellProvider` são Client Components
- `ShellProvider` compartilha estado do drawer mobile via Context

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
| Mobile (`< md`) | `MenuToggle` + marca "FlowForge" |
| Desktop (`≥ md`) | Apenas `MenuToggle` (marca fica na Sidebar) |

## Componentes Fundamentais (`components/ui/`)

| Componente | Props Principais | Descrição |
|------------|------------------|-----------|
| `Button` | `variant: primary\|secondary\|ghost\|destructive`, `size: sm\|md` | Botão base; `buttonVariants()` expõe classes para `<Link>` |
| `Card` | `className` | Painel de superfície sem padding interno |
| `Badge` | `tone: accent\|success\|warning\|error\|neutral` | Selos de status |
| `EmptyState` | `title`, `description`, `icon?` | Estado vazio/placeholder honesto |
| `PageHeader` | `title`, `description` | Cabeçalho padrão das páginas internas |

## Server vs Client Components

| Arquivo | Tipo | Justificativa |
|---------|------|---------------|
| `app/layout.tsx` | Server | Metadata, fontes |
| `app/page.tsx` | Server | Conteúdo estático, SEO |
| `app/(app)/layout.tsx` | Server | Composição do shell |
| `app/(app)/*/page.tsx` | Server | Páginas sem interatividade |
| `components/app/shell-provider.tsx` | **Client** | Context + estado drawer |
| `components/app/sidebar.tsx` | **Client** | `usePathname`, `useEffect`, `ShellContext` |
| `components/app/menu-toggle.tsx` | **Client** | Interação + `ShellContext` |
| `components/app/topbar.tsx` | Server | Apenas renderiza `MenuToggle` |
| `components/app/page-header.tsx` | Server | Sem estado |
| `components/ui/*` | Server | Componentes puros de apresentação |

> Regra: **"use client" apenas onde necessário**. Nenhum componente UI de apresentação usa `use client`.

## Navegação e Rotas

| Rota | Descrição | Estado |
|------|-----------|--------|
| `/` | Landing page pública | Implementada |
| `/dashboard` | Visão geral (placeholder) | Shell + EmptyState |
| `/workflows` | Biblioteca/editor (placeholder) | Shell + EmptyState |
| `/executions` | Histórico (placeholder) | Shell + EmptyState |
| `/credentials` | Gestão de segredos (placeholder) | Shell + EmptyState |
| `/settings` | Configurações (placeholder) | Shell + EmptyState |

Todas as rotas internas usam o layout `(app)` e exibem `EmptyState` honesto — **sem dados simulados**.

## Environment

`.env.example`:
```
NEXT_PUBLIC_API_URL=http://localhost:8080
```

- Apenas variáveis `NEXT_PUBLIC_*` são embutidas no bundle
- `.env` real **não** versionado (`.gitignore` já inclui `.env*`)

## Limitações Atuais

1. **Sem conexão com backend** — páginas internas são placeholders
2. **Sem autenticação** — não há login, sessão ou áreas privadas
3. **Sem editor visual** — Workflows página apenas reserva espaço
4. **Sem WebSocket/Realtime** — não há atualizações ao vivo
5. **Sem testes E2E formais** — validação visual feita via Playwright ad-hoc

## Dívidas Técnicas Conhecidas

1. `package-lock.json` fora do repo Git — warning do Turbopack (configurar `turbopack.root`)
2. Sidebar mobile: z-index do drawer (z-40) vs Topbar (z-20) funciona, mas documentar
3. `EmptyState` aceita `ReactNode` para ícone — tipar como `LucideIcon` ou `React.ElementType` em próxima fase
4. `ShellProvider` não persiste estado entre reloads (intencional para Prompt 9)

## Validações Realizadas

| Check | Comando | Resultado |
|-------|---------|-----------|
| Lint | `npm run lint` | ✅ exit 0 |
| TypeScript | `npx tsc --noEmit` | ✅ exit 0 |
| Build | `npm run build` | ✅ exit 0 |
| Rotas | Build output | ✅ 9 rotas (7 páginas + _not-found + layout) |
| Smoke HTTP | `curl /` | ✅ 200 |
| Visual Desktop | Playwright | ✅ 5/5 testes |
| Visual Tablet | Playwright | ✅ 1/1 testes |
| Visual Mobile | Playwright | ✅ 3/3 testes |
| Regressão Backend | `mvn test` | ✅ 102 testes, 0 falhas |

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