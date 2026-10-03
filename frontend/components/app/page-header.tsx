import type { ReactNode } from "react";

export interface PageHeaderProps {
  title: string;
  description: string;
  /** Ações rápidas do cabeçalho (ex.: botão “Criar workflow”). */
  actions?: ReactNode;
}

/** Cabeçalho padrão das páginas dentro do shell. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        <p className="text-sm text-foreground-secondary">{description}</p>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}
