import type { HTMLAttributes } from "react";

export type CardProps = HTMLAttributes<HTMLDivElement>;

/**
 * Painel de superfície do tema escuro.
 * Sem padding interno padrão: quem usa define o espaçamento via `className`
 * (ex.: `<Card className="p-8">`), evitando conflito de utilitários.
 */
export function Card({ className = "", ...props }: CardProps) {
  return <div className={`rounded-lg border border-border bg-surface ${className}`} {...props} />;
}
