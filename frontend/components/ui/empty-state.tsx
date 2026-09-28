import type { ReactNode } from "react";

export interface EmptyStateProps {
  /** Título curto da área vazia/construção. */
  title: string;
  /** Contexto honesto sobre o estado atual da funcionalidade. */
  description: string;
  /** Ícone decorativo opcional (lucide). */
  icon?: ReactNode;
}

/** Estado vazio/placeholder exibido dentro de um `Card`. */
export function EmptyState({ title, description, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 text-center">
      {icon ? (
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-surface-raised text-foreground-muted"
        >
          {icon}
        </span>
      ) : null}
      <div className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="max-w-prose text-sm leading-6 text-foreground-secondary">{description}</p>
      </div>
    </div>
  );
}
