"use client";

import { Menu, X } from "lucide-react";
import { useShell } from "./shell-provider";

/**
 * Abre/fecha o drawer da sidebar no mobile (< md).
 * `md:hidden` — em telas médias+ o menu é sempre visível.
 */
export function MenuToggle() {
  const { menuOpen, setMenuOpen } = useShell();

  return (
    <button
      type="button"
      id="menu-toggle"
      aria-expanded={menuOpen}
      aria-controls="app-sidebar"
      aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
      onClick={() => setMenuOpen(!menuOpen)}
      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border text-foreground-secondary transition-colors hover:bg-surface-raised hover:text-foreground md:hidden"
    >
      {menuOpen ? (
        <X aria-hidden="true" className="h-5 w-5" />
      ) : (
        <Menu aria-hidden="true" className="h-5 w-5" />
      )}
    </button>
  );
}
