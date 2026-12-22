import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export interface AuthShellProps {
  /** Título da tela (`h1`). */
  title: string;
  /** Contexto curto abaixo do título. */
  description: string;
  /** Formulário. */
  children: ReactNode;
  /** Link complementar (ex.: "Criar conta"). */
  footer?: ReactNode;
}

/**
 * Moldura das telas públicas (/login e /register).
 * Mantém a marca, o skip-link e os tokens do Prompt 9 — não é um shell novo.
 */
export function AuthShell({ title, description, children, footer }: AuthShellProps) {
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

          <Link
            href="/"
            className="text-sm text-foreground-secondary transition-colors hover:text-foreground"
          >
            Página inicial
          </Link>
        </div>
      </header>

      <main id="conteudo" className="flex flex-1 items-center justify-center px-4 py-10 md:py-14">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-foreground-secondary">{description}</p>

          <Card className="mt-6 p-6 md:p-8">{children}</Card>

          {footer ? (
            <p className="mt-6 text-center text-sm text-foreground-secondary">{footer}</p>
          ) : null}
        </div>
      </main>
    </div>
  );
}
