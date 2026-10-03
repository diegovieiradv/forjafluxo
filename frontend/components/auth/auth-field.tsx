import type { InputHTMLAttributes, ReactNode } from "react";

export interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Id do campo — precisa casar com o `htmlFor` do rótulo. */
  id: string;
  label: string;
  /** Texto de apoio permanente (ex.: requisitos da senha). */
  hint?: ReactNode;
  /** Erro de validação deste campo. */
  error?: string | null;
}

/**
 * Campo de formulário das telas públicas: rótulo real ligado ao input,
 * `aria-invalid`/`aria-describedby` e mensagem de erro anunciada via `role="alert"`.
 */
export function AuthField({
  id,
  label,
  hint,
  error,
  className = "",
  ...props
}: AuthFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={[
          "h-11 w-full rounded-lg border bg-surface-raised px-3 text-sm text-foreground",
          "placeholder:text-foreground-muted transition-colors",
          error ? "border-error" : "border-border focus:border-accent",
          className,
        ].join(" ")}
        {...props}
      />
      {hint ? (
        <p id={hintId} className="text-xs leading-5 text-foreground-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs leading-5 text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
