"use client";

import { useCallback, useEffect } from "react";
import { Blocks, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NodeLibraryProps {
  /**
   * Drawer aberto. Abaixo de `lg` controla o drawer; em `lg+` o painel é uma
   * coluna estática sempre visível e o estado é ignorado.
   */
  open: boolean;
  onClose: () => void;
}

/**
 * Biblioteca de nós — placeholder desta fase (nenhum dado de exemplo).
 *
 * Comportamento responsivo espelha o `Sidebar`:
 *   < lg   drawer à direita (translate + backdrop), fechável por toggle/Escape;
 *   >= lg  coluna estática de 280px, sempre visível.
 *
 * O id `"node-library-toggle"` é o mesmo usado pelo botão no cabeçalho do
 * editor (mesmo padrão literal do `"menu-toggle"` do Shell).
 */
export function NodeLibrary({ open, onClose }: NodeLibraryProps) {
  // Caminho único de fechamento: fecha o drawer e devolve o foco ao botão que
  // o abriu. `useCallback` mantém a identidade estável entre renders (troca de
  // identidade apenas quando `onClose` muda), evitando recriar o listener do
  // Escape a cada render.
  const closeAndRefocus = useCallback(() => {
    onClose();
    document.getElementById("node-library-toggle")?.focus();
  }, [onClose]);

  // Escape fecha o drawer e devolve o foco ao botão que o abriu.
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeAndRefocus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, closeAndRefocus]);

  // Drawer aberto em viewport estreito: fecha ao cruzar o breakpoint do desktop,
  // onde a biblioteca volta a ser apenas a coluna estática.
  useEffect(() => {
    if (!open) return;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) onClose();
    };

    desktopQuery.addEventListener("change", handleViewportChange);
    return () => desktopQuery.removeEventListener("change", handleViewportChange);
  }, [open, onClose]);

  return (
    <>
      {/* Fundo escurecido do drawer (apenas < lg). Decorativo: não recebe foco. */}
      <div
        aria-hidden="true"
        onClick={closeAndRefocus}
        className={`fixed inset-0 z-40 bg-black/70 transition-opacity duration-200 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        id="node-library"
        aria-label="Biblioteca de nós"
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col border-l border-border bg-surface",
          "transition-[transform,visibility] duration-200",
          "lg:visible lg:static lg:z-auto lg:max-w-none lg:translate-x-0",
          // `invisible` com o drawer fechado tira o painel do fluxo de foco
          // sem esconder a biblioteca no desktop (lg:visible).
          open ? "visible translate-x-0" : "invisible translate-x-full",
        ].join(" ")}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">Biblioteca de nós</h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Fechar biblioteca"
            onClick={closeAndRefocus}
            className="shrink-0 lg:hidden"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-1 flex-col items-start gap-3 overflow-y-auto p-4">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface-raised text-foreground-muted"
          >
            <Blocks className="h-5 w-5" />
          </span>
          <p className="text-sm leading-6 text-foreground-secondary">
            Os nós disponíveis aparecerão aqui quando a paleta de componentes for
            adicionada. Nenhum nó de exemplo é exibido nesta fase.
          </p>
        </div>
      </aside>
    </>
  );
}
