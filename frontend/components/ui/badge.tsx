import type { HTMLAttributes } from "react";

export type BadgeTone = "accent" | "success" | "warning" | "error" | "neutral";

const toneClasses: Record<BadgeTone, string> = {
  accent: "border border-accent/40 bg-accent-dim text-accent",
  success: "border border-success/40 bg-success/10 text-success",
  warning: "border border-warning/40 bg-warning/10 text-warning",
  error: "border border-error/40 bg-error/10 text-error",
  neutral: "border border-border bg-surface-raised text-foreground-secondary",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/**
 * Selos curtos de status/etiqueta. Fundação da identidade visual — nenhum
 * placeholder do Prompt 9/26 exibe estados reais, então o componente ainda
 * não é referenciado pelas páginas.
 */
export function Badge({ tone = "neutral", className = "", ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${toneClasses[tone]} ${className}`}
      {...props}
    />
  );
}
