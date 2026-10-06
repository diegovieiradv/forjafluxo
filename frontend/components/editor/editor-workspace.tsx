"use client";

import { EditorCanvas } from "./editor-canvas";
import { NodeLibrary } from "./node-library";

interface EditorWorkspaceProps {
  /** Drawer da biblioteca aberto (só tem efeito abaixo de `lg`). */
  libraryOpen: boolean;
  /** Fecha o drawer sem tocar no estado do cabeçalho. */
  onCloseLibrary: () => void;
}

/**
 * Área de trabalho do editor: biblioteca de nós + canvas, lado a lado.
 *
 * Importado dinamicamente com `ssr: false` na página da rota — o canvas é uma
 * superfície de DOM puro e só é montado no browser.
 */
export function EditorWorkspace({
  libraryOpen,
  onCloseLibrary,
}: EditorWorkspaceProps) {
  return (
    <div className="flex min-h-0 flex-1">
      <NodeLibrary open={libraryOpen} onClose={onCloseLibrary} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <EditorCanvas />
      </div>
    </div>
  );
}
