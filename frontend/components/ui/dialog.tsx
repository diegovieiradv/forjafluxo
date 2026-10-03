"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface DialogProps {
  /** Pedido de fechamento (Esc, clique no fundo ou botão do rodapé). */
  onClose: () => void;
  /** Título curto — vira o `aria-labelledby` do diálogo. */
  title: string;
  /** Texto de apoio opcional — vira o `aria-describedby` do diálogo. */
  description?: string;
  children: ReactNode;
  /**
   * Ações do rodapé (botões). Fica FORA do `<form>` dos `children`: um submit
   * deve apontar para o form via `form="<id>"`.
   */
  footer: ReactNode;
  /** Enviando: trava Esc e clique no fundo para não perder o estado do envio. */
  busy?: boolean;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Modal acessível sem dependências (nada de radix/dialog).
 *
 * Comportamento:
 *  - `role="dialog"` + `aria-modal` + rótulo/descrição ligados por id;
 *  - foco inicial no diálogo, devolvido ao elemento de origem ao desmontar;
 *  - Esc fecha (a menos que `busy`), Tab mantém o foco preso no diálogo;
 *  - fundo escurecido clicável fecha; trava o scroll do body enquanto aberto.
 *
 * O componente é montado APENAS quando o diálogo deve aparecer: quem chama
 * renderiza/remova, então montar = abrir e desmontar = fechar (o cleanup dos
 * efeitos devolve o foco e destrava o scroll).
 */
export function Dialog({
  onClose,
  title,
  description,
  children,
  footer,
  busy = false,
}: DialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  // Foco: guarda o elemento de origem, foca o diálogo e devolve o foco ao fechar.
  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  // Esc fecha; Tab mantém o foco preso dentro do diálogo (trap básico).
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (busy) return;
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && dialog.contains(active);

      if (event.shiftKey) {
        // Shift+Tab no primeiro (ou fora / no próprio diálogo) volta para o último.
        if (!inside || active === first || active === dialog) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, onClose]);

  // Segurança: o portal só existe no browser (nunca é montado no servidor).
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Fundo escurecido. Decorativo (aria-hidden), fecha ao clicar. */}
      <div
        aria-hidden="true"
        onClick={busy ? undefined : onClose}
        className="absolute inset-0 bg-black/70"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className="relative flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col gap-5 overflow-y-auto rounded-lg border border-border bg-surface p-6"
      >
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-base font-semibold text-foreground">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="text-sm leading-6 text-foreground-secondary">
              {description}
            </p>
          ) : null}
        </div>
        {children}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
      </div>
    </div>,
    document.body,
  );
}
