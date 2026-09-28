"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface ShellContextValue {
  /** Estado do drawer mobile (sidebar). No desktop (md+) o menu é sempre visível. */
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  closeMenu: () => void;
}

const ShellContext = createContext<ShellContextValue | null>(null);

/**
 * Estado compartilhado do App Shell.
 * Mantido em um único provider client-side para que `Sidebar`, `MenuToggle` e
 * o lock de scroll conversem sem transformar layout/topbar em client components.
 * As funções são estáveis (`useCallback`) para o efeito de fechar o menu na
 * navegação não re-executar a cada render.
 */
export function ShellProvider({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpenState] = useState(false);

  const setMenuOpen = useCallback((open: boolean) => setMenuOpenState(open), []);
  const closeMenu = useCallback(() => setMenuOpenState(false), []);

  const value = useMemo(
    () => ({ menuOpen, setMenuOpen, closeMenu }),
    [menuOpen, setMenuOpen, closeMenu],
  );

  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell(): ShellContextValue {
  const context = useContext(ShellContext);
  if (context === null) {
    throw new Error("useShell precisa ser usado dentro de <ShellProvider>.");
  }
  return context;
}
