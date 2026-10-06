"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
} from "@xyflow/react";

/**
 * Rótulos PT-BR dos controles do canvas. Os defaults da lib são em inglês e as
 * chaves abaixo são as únicas que o renderer `Controls` lê; as demais seguem o
 * `defaultAriaLabelConfig` do pacote.
 */
const CONTROLS_ARIA_LABELS = {
  "controls.ariaLabel": "Controles do canvas",
  "controls.zoomIn.ariaLabel": "Aumentar zoom",
  "controls.zoomOut.ariaLabel": "Diminuir zoom",
  "controls.fitView.ariaLabel": "Ajustar visualização",
};

/*
 * Referências estáveis fora do render: um literal `[]` novo a cada render faria
 * o React Flow ressincronizar o store infinitamente. Este prompt só estabelece a
 * base — nenhum nó ou aresta é modelado aqui (isso vem na próxima etapa).
 */
const EMPTY_NODES: Node[] = [];
const EMPTY_EDGES: Edge[] = [];

/**
 * Canvas vazio do editor.
 *
 * `fitView` é seguro sem nós: o `fitViewport` da lib retorna cedo quando o
 * conjunto está vazio, então nada quebra esperando elementos que não existem.
 */
export function EditorCanvas() {
  return (
    <ReactFlowProvider>
      <ReactFlow
        nodes={EMPTY_NODES}
        edges={EMPTY_EDGES}
        fitView
        colorMode="dark"
        aria-label="Canvas do editor de workflow"
        ariaLabelConfig={CONTROLS_ARIA_LABELS}
      >
        <Background variant={BackgroundVariant.Dots} />
        {/* `showInteractive` desligado: alternar interatividade não faz sentido
            num canvas ainda sem elementos a editar. */}
        <Controls showFitView showZoom showInteractive={false} />
      </ReactFlow>
    </ReactFlowProvider>
  );
}
