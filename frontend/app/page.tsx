import Link from "next/link";
import { ArrowRight, Blocks, Sparkles, Terminal } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: "Identidade visual",
    description:
      "Cores, tipografia e espaçamento centralizados em tokens no globals.css, com tema escuro fixo e contraste verificado (WCAG AA).",
  },
  {
    icon: Blocks,
    title: "App Shell responsivo",
    description:
      "Sidebar com estado ativo, topbar e área de conteúdo: drawer de menu no mobile, ícones no tablet e labels completos no desktop.",
  },
  {
    icon: Terminal,
    title: "Base Next.js 16",
    description:
      "App Router com Server Components por padrão, Tailwind 4 e ESLint 9 — mais cliente de API e autenticação já conectados ao backend.",
  },
] as const;

const NEXT_STEPS = [
  "Editor visual de workflows",
  "Histórico e logs de execuções",
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-accent focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground"
      >
        Pular para o conteúdo
      </a>

      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" aria-label="Forja Fluxo — página inicial" className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-xs font-bold text-background"
            >
              F
            </span>
            <span className="text-sm font-semibold text-foreground">Forja Fluxo</span>
          </Link>

          <nav aria-label="Navegação principal" className="flex items-center gap-6">
            <Link
              href="/workflows"
              className="text-sm text-foreground-secondary transition-colors hover:text-foreground"
            >
              Workflows
            </Link>
            <Link href="/login" className={buttonVariants("secondary")}>
              Entrar
            </Link>
            <Link href="/register" className={buttonVariants()}>
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      <main id="conteudo" className="flex-1">
        {/* Hero */}
        <section className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <p className="text-sm font-medium uppercase tracking-widest text-accent">
            Plataforma de automação visual
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-foreground md:text-5xl">
            Construa, execute e acompanhe workflows em um só lugar.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-foreground-secondary">
            O Forja Fluxo reúne a criação de fluxos, a execução e o monitoramento em uma
            interface escura e direta. O cadastro e o login já falam com a API do backend
            e protegem as áreas internas.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/dashboard" className={buttonVariants()}>
              Abrir o dashboard
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href="/workflows" className={buttonVariants("secondary")}>
              Ver workflows
            </Link>
          </div>
        </section>

        {/* Destaques da base */}
        <section aria-labelledby="destaques" className="border-t border-border bg-surface/50">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-20">
            <h2 id="destaques" className="text-2xl font-semibold text-foreground">
              O que esta base entrega
            </h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-3">
              {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
                <li key={title}>
                  <Card className="flex h-full flex-col gap-4 p-6">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface-raised text-accent"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="flex flex-col gap-2">
                      <h3 className="text-base font-semibold text-foreground">{title}</h3>
                      <p className="text-sm leading-6 text-foreground-secondary">{description}</p>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Próximas etapas (honestas: sem dados simulados) */}
        <section aria-labelledby="proximas" className="border-t border-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-20">
            <div className="grid gap-8 md:grid-cols-2 md:items-start">
              <div>
                <h2 id="proximas" className="text-2xl font-semibold text-foreground">
                  Próximas etapas
                </h2>
                <p className="mt-3 max-w-prose text-sm leading-6 text-foreground-secondary">
                  A identidade, o app shell, a camada de API e a autenticação já estão
                  conectados. O dashboard e o CRUD de workflows buscam dados reais da
                  API; o editor visual e o histórico de execuções seguem como próximas
                  etapas.
                </p>
              </div>
              <ul className="flex flex-col gap-3">
                {NEXT_STEPS.map((step) => (
                  <li
                    key={step}
                    className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-foreground-secondary"
                  >
                    <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-foreground-muted md:flex-row md:items-center md:justify-between md:px-6">
          <p>Forja Fluxo — automação visual de workflows.</p>
          <p>Base conectada à API: identidade visual, app shell, autenticação, workflows e dashboard.</p>
        </div>
      </footer>
    </div>
  );
}
