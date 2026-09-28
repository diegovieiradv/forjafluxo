import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent font-medium text-background hover:bg-accent-hover active:bg-accent-hover disabled:bg-disabled disabled:text-disabled",
  secondary:
    "border border-border bg-surface font-medium text-foreground hover:bg-surface-raised disabled:bg-disabled disabled:text-disabled",
  ghost:
    "font-medium text-foreground-secondary hover:bg-surface-raised hover:text-foreground disabled:text-disabled",
  destructive:
    "bg-error font-medium text-background hover:opacity-90 disabled:bg-disabled disabled:text-disabled",
};

const sizeClasses: Record<ButtonSize, string> = {
  // 36px — para ações densas em contextos desktop (AA exige 24px; 44px é AAA).
  sm: "h-9 gap-1.5 px-3 text-sm",
  // 44px — alvo de toque confortável no mobile (>= 44px).
  md: "h-11 gap-2 px-4 text-sm",
};

/**
 * Classes de um botão para quem precisa do elemento por fora do componente,
 * por exemplo um `<Link className={buttonVariants("primary")}>`.
 * Usa o mesmo mapa de variantes do `Button`, sem dependência extra.
 */
export function buttonVariants(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
): string {
  return [
    "inline-flex items-center justify-center rounded-lg transition-colors",
    "disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
  ].join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return <button type={type} className={`${buttonVariants(variant, size)} ${className}`} {...props} />;
}
