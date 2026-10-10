"use client";

import { useCallback, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FLOW_NODE_CATALOG, FLOW_NODE_TYPES, type FlowNodeType } from "./flow-node-types";

interface NodeLibraryProps {
  /**
   * Drawer aberto. Abaixo de `lg` controla o drawer; em `lg+` o painel é uma
   * coluna estática sempre visível e o estado é ignorado.
   */
  open: boolean;
  onClose: () => void;
  /** Adiciona um tipo do catálogo ao canvas. O estado vive no workspace. */
  onAddNode: (type: FlowNodeType) => void;
}

/**
 * Biblioteca de nós: catálogo visual do editor (bloco visível, sem
 * configuração nesta etapa).
 *
 * Comportamento responsivo espelha o `Sidebar`:
 *   < lg   drawer à direita (translate + backdrop), fechável por toggle/Escape;
 *   >= lg  coluna estática de 280px, sempre visível.
 *
 * O id `"node-library-toggle"` é o mesmo usado pelo botão no cabeçalho do
 * editor (mesmo padrão literal do `"menu-toggle"` do Shell).
 */
export function NodeLibrary({ open, onClose, onAddNode }: NodeLibraryProps) {
  // Caminho único de fechamento: fecha o drawer e devolve o foco ao botão que
  // o abriu. `useCallback` mantém a identidade estável entre renders (troca de
  // identidade apenas quando `onClose` muda), evitando recriar o listener do
  // Escape a cada render.
  const closeAndRefocus = useCallback(() => {
    onClose();
    document.getElementById("node-library-toggle")?.focus();
  }, [onClose]);

  // Adicionar um nó fecha o drawer abaixo de `lg` (senão o painel cobriria o
  // canvas recém-populado) e devolve o foco ao toggle. Em `lg+` a biblioteca é
  // coluna estática: adicionar mantém o painel aberto para inserir em sequência.
  const handleAdd = useCallback(
    (type: FlowNodeType) => {
      onAddNode(type);

      if (!window.matchMedia("(min-width: 1024px)").matches) {
        closeAndRefocus();
      }
    },
    [onAddNode, closeAndRefocus],
  );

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

        <ul className="flex flex-1 flex-col gap-2 overflow-y-auto p-4">
          {FLOW_NODE_TYPES.map((type) => {
            const { Icon, label, description, category } = FLOW_NODE_CATALOG[type];

            return (
              <li key={type}>
                <Button
                  variant="secondary"
                  size="md"
                  aria-label={`Adicionar ${label}`}
                  onClick={() => handleAdd(type)}
                  // `md` fixa a altura em 44px, mas a descrição ocupa duas
                  // linhas: `h-auto!` libera a altura e `min-h-11` mantém o
                  // alvo de toque >= 44px.
                  className="h-auto! min-h-11 w-full"
                >
                  {/* O botão é `justify-center`/`px-4`: o span interno ocupa a
                      largura toda e alinha o conteúdo à esquerda. */}
                  <span className="flex w-full items-center gap-3 text-left">
                    <span
                      aria-hidden="true"
                      className={[
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-raised",
                        category === "trigger"
                          ? "text-accent"
                          : category === "logic"
                            ? "text-warning"
                            : "text-foreground",
                      ].join(" ")}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">{label}</span>
                      <span className="text-xs leading-5 text-foreground-muted">
                        {description}
                      </span>
                    </span>
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      </aside>
    </>
  );
}
