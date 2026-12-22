"use client";

import { useEffect, useRef } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge as RFEdge,
  type EdgeChange,
  type IsValidConnection,
  type Node as RFNode,
  type NodeChange,
  type OnConnect,
  type OnConnectEnd,
} from "@xyflow/react";
import type { FlowEdge, FlowNode, FlowNodeData } from "./flow-node-types";
import { nodeTypes } from "./node-components";

/**
 * Type alias for ReactFlow's Node that preserves FlowNodeData typing.
 * ReactFlow expects generic Node<T>, and we need to pass FlowNodeData.
 */
type RFNodeWithFlowData = RFNode<FlowNodeData>;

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
 * O canvas nunca cresce além do tamanho natural dos nós: sem isso o `fitView`
 * ampliaria um grafo pequeno até o teto de zoom da lib (2x) e a grade cresceria
 * para fora da tela muito rápido.
 */
const FIT_VIEW_OPTIONS = { maxZoom: 1 } as const;

/**
 * Opções para o fitView do React Flow.
 * Definidas localmente pois não são exportadas por @xyflow/react.
 * Exportado para uso em editor-workspace.tsx.
 */
export type FitViewOpts = {
  nodes?: unknown[];
  duration?: number;
  maxZoom?: number;
  minZoom?: number;
  padding?: number;
};

interface EditorCanvasProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  onNodesChange: (changes: NodeChange<FlowNode>[]) => void;
  onEdgesChange: (changes: EdgeChange<FlowEdge>[]) => void;
  onConnect: OnConnect;
  /**
   * Fim do gesto de conexão, inclusive quando a lib recusou — é o único
   * caminho para transformar a recusa em texto.
   */
  onConnectEnd: OnConnectEnd;
  /** Mesmo predicado usado em `onConnect`: impede soltar um link inválido. */
  isValidConnection: IsValidConnection<FlowEdge>;
  /** Callback opcional para receber a instância do React Flow. */
  onInit?: (instance: { fitView: (opts?: FitViewOpts) => void }) => void;
}

/**
 * Canvas do editor — COMPONENTE CONTROLADO.
 *
 * Todo o estado (nós, arestas, seleção) vive no `EditorWorkspace`; aqui só
 * ficam a representação do grafo e as ligações para os callbacks. Assim as
 * regras ficam testáveis fora do canvas e o React Flow permanece um renderer.
 *
 * O mapa `nodeTypes` vem de módulo (`node-components`) — um objeto novo a cada
 * render faria o store ressincronizar em loop.
 */
export function EditorCanvas(props: EditorCanvasProps) {
  const { onInit, ...rest } = props;

  return (
    <ReactFlowProvider>
      <FlowGraph {...rest} onInit={onInit} />
    </ReactFlowProvider>
  );
}

function FlowGraph({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onConnectEnd,
  isValidConnection,
  onInit,
}: EditorCanvasProps) {
  const reactFlowInstance = useReactFlow();
  const onInitCalled = useRef(false);

  // Chama o callback onInit apenas uma vez
  useEffect(() => {
    if (!onInitCalled.current) {
      onInitCalled.current = true;
      if (onInit) {
        // Passa apenas o que precisamos: fitView com um tipo mais flexível
        onInit({
          fitView: (opts?: { nodes?: unknown[]; duration?: number }) => {
            reactFlowInstance.fitView({
              ...opts,
              nodes: opts?.nodes as RFNodeWithFlowData[] | undefined,
            } as Parameters<typeof reactFlowInstance.fitView>[0]);
          },
        });
      }
    }
  }, [onInit, reactFlowInstance]);

  const { fitView } = useReactFlow();
  const nodeCount = nodes.length;

  /*
   * Mantém o grafo inteiro em quadro conforme ele cresce. O disparo é o NÚMERO
   * de nós — nunca a identidade do array: arrastar troca a identidade a cada
   * quadro e reencaixaria o zoom no meio do arraste.
   */
  useEffect(() => {
    fitView({ duration: 200, ...FIT_VIEW_OPTIONS });
  }, [nodeCount, fitView]);

  return (
    <ReactFlow<RFNodeWithFlowData, RFEdge>
      nodes={nodes as unknown as RFNodeWithFlowData[]}
      edges={edges as unknown as RFEdge[]}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange as (changes: NodeChange<RFNodeWithFlowData>[]) => void}
      onEdgesChange={onEdgesChange as (changes: EdgeChange<RFEdge>[]) => void}
      onConnect={onConnect}
      onConnectEnd={onConnectEnd}
      isValidConnection={isValidConnection}
      // Backspace é atalho de texto em campos de texto; "Delete" é o teclado
      // canônico de remoção de elementos. Remoção primária continua sendo o
      // botão "Remover" da barra do workspace.
      deleteKeyCode={["Delete"]}
      fitView
      fitViewOptions={FIT_VIEW_OPTIONS}
      colorMode="dark"
      aria-label="Canvas do editor de workflow"
      ariaLabelConfig={CONTROLS_ARIA_LABELS}
    >
      <Background variant={BackgroundVariant.Dots} />
      {/* `showInteractive` desligado: alternar interatividade não cabe nesta
          etapa — o canvas é editável por padrão. */}
      <Controls showFitView showZoom showInteractive={false} />
    </ReactFlow>
  );
}