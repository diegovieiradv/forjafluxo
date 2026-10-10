"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type IsValidConnection,
  type NodeChange,
  type NodeRemoveChange,
  type OnConnectEnd,
} from "@xyflow/react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditorCanvas } from "./editor-canvas";
import { NodeLibrary } from "./node-library";
import { NodePropertiesPanel } from "./node-properties-panel";
import {
  createEdgeId,
  createInitialGraph,
  createNode,
  describeRemoval,
  nextNodePosition,
  removeElements,
  updateNodeConfig,
  validateConnection,
  type NodeConfigPatch,
} from "./flow-rules";
import type { FlowEdge, FlowNode, FlowNodeType } from "./flow-node-types";

interface EditorWorkspaceProps {
  /** Drawer da biblioteca aberto (só tem efeito abaixo de `lg`). */
  libraryOpen: boolean;
  /** Fecha o drawer sem tocar no estado do cabeçalho. */
  onCloseLibrary: () => void;
  /** Drawer do painel de configuração aberto (só tem efeito abaixo de `lg`). */
  propertiesOpen: boolean;
  /** Fecha o painel sem tocar no estado do cabeçalho. */
  onCloseProperties: () => void;
}

/*
 * Estado inicial do grafo: sempre vazio. Nenhum nó nasce sozinho e nada é
 * lido de storage/API — recarregar a página volta ao canvas em branco.
 */
const INITIAL_GRAPH = createInitialGraph();

function isNodeRemoveChange(change: NodeChange<FlowNode>): change is NodeRemoveChange {
  return change.type === "remove";
}

/**
 * Área de trabalho do editor: biblioteca de nós + canvas + painel de
 * configuração, lado a lado.
 *
 * DONO DO ESTADO: aqui ficam nós, arestas, seleção e o feedback para o
 * usuário. O canvas é só o renderer, a biblioteca só dispara a intenção de
 * adicionar um tipo e o painel só emite patches de configuração.
 *
 * Importado dinamicamente com `ssr: false` na página da rota — o canvas é uma
 * superfície de DOM puro e só é montado no browser.
 */
export function EditorWorkspace({
  libraryOpen,
  onCloseLibrary,
  propertiesOpen,
  onCloseProperties,
}: EditorWorkspaceProps) {
  const [nodes, setNodes, onNodesChangeBase] = useNodesState<FlowNode>(INITIAL_GRAPH.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>(INITIAL_GRAPH.edges);
  const [feedback, setFeedback] = useState<string | null>(null);
  /**
   * Alvo estável do foco programático depois de uma remoção (ver o efeito
   * abaixo). É o wrapper do canvas, montado na árvore enquanto o editor
   * existir — diferente do nó excluído ou do botão "Remover", que fica
   * desabilitado quando a seleção acaba.
   */
  const canvasAreaRef = useRef<HTMLDivElement>(null);

  /*
   * Único ponto de anúncio de remoção: compara a contagem anterior com a
   * atual. Assim não importa se a remoção veio do botão, do Delete, ou de
   * ambos no mesmo lote — a contagem é o delta real de elementos e nunca
   * conta duas vezes a mesma aresta (o próprio React Flow já emite a remoção
   * das arestas ligadas a um nó removido). A FRASE, porém, é contada por
   * ação do usuário (nó primeiro, conexões como sufixo) e não por soma —
   * ver `describeRemoval`.
   */
  const previousCounts = useRef({ nodes: nodes.length, edges: edges.length });

  useEffect(() => {
    const removedNodes = previousCounts.current.nodes - nodes.length;
    const removedEdges = previousCounts.current.edges - edges.length;
    previousCounts.current = { nodes: nodes.length, edges: edges.length };

    const message = describeRemoval(removedNodes, removedEdges);
    if (message === null) return;

    setFeedback(message);

    /*
     * MINOR-2 — foco após remoção. Excluir com `Delete` remove o próprio nó
     * que tinha o foco e o navegador joga o foco no `body`, deixando o
     * teclado sem ponto de referência. O alvo é o wrapper do canvas com
     * `tabIndex={-1}` porque: (a) existe em todo estado do editor; (b) fica
     * fora da ordem de Tab, então só recebe foco programático; (c) não é o
     * botão "Remover", que é desabilitado junto com a seleção e não aceita
     * foco; e (d) não mexe em `ReactFlowProvider`/`Controls` — só a div
     * embrulhadora ganha `tabIndex`. Só roda quando algo realmente saiu, e a
     * biblioteca/drawer apenas ADICIONA nós, então nunca disputa este foco
     * nem o `closeAndRefocus` do drawer é afetado.
     */
    canvasAreaRef.current?.focus();
  }, [nodes.length, edges.length]);

  /*
   * Embrulhado porque o React Flow aplica as remoções dos nós, mas as arestas
   * incidentes podem sobreviver se vierem de outro caminho. Reaplicar o
   * `removeElements` é idempotente: um segundo filtro não muda nada.
   */
  const handleNodesChange = useCallback(
    (changes: NodeChange<FlowNode>[]) => {
      onNodesChangeBase(changes);

      const removedNodeIds = changes.filter(isNodeRemoveChange).map((change) => change.id);
      if (removedNodeIds.length > 0) {
        setEdges(
          (current) =>
            removeElements({ nodeIds: removedNodeIds, edgeIds: [] }, [], current).edges,
        );
      }
    },
    [onNodesChangeBase, setEdges],
  );

  /** Adiciona um tipo do catálogo já selecionado, na próxima vaga da grade. */
  const handleAddNode = useCallback(
    (type: FlowNodeType) => {
      setNodes((current) => {
        const node = createNode(type, nextNodePosition(current.length));
        // O novo nó é o foco: os anteriores deixam de aparecer como ativos.
        const previous = current.map((existing) =>
          existing.selected ? { ...existing, selected: false } : existing,
        );
        return [...previous, node];
      });
      setFeedback(null);
    },
    [setNodes],
  );

  /**
   * Patch de configuração vindo do painel. Não mexe no `feedback`: editar um
   * campo não é evento de tela, e o próprio painel já mostra o erro por campo.
   */
  const handleUpdateConfig = useCallback(
    (nodeId: string, patch: NodeConfigPatch) => {
      setNodes((current) => updateNodeConfig(current, nodeId, patch));
    },
    [setNodes],
  );

  /**
   * Conexão aceita pelo `onConnect`. O mesmo predicado do `isValidConnection`
   * roda de novo aqui porque a lib valida visualmente durante o arraste, mas só
   * garante o resultado ao soltar.
   */
  const handleConnect = useCallback(
    (connection: Connection) => {
      const validation = validateConnection(connection, nodes, edges);
      if (!validation.ok) {
        setFeedback(validation.reason);
        return;
      }

      setEdges((current) =>
        addEdge(
          {
            ...connection,
            id: createEdgeId(
              connection.source,
              connection.sourceHandle,
              connection.target,
              connection.targetHandle,
            ),
          },
          current,
        ),
      );
      setFeedback(null);
    },
    [nodes, edges, setEdges],
  );

  const isValidConnection = useCallback<IsValidConnection<FlowEdge>>(
    (candidate) => validateConnection(candidate, nodes, edges).ok,
    [nodes, edges],
  );

  /*
   * A lib só dispara `onConnect` quando `isValidConnection` aprova, então uma
   * tentativa recusada jamais chega lá — e o motivo PT-BR da recusa ficaria
   * invisível. `onConnectEnd` entrega o estado final do gesto: é aqui que a
   * rejeição vira texto para quem lê a tela.
   */
  const handleConnectEnd = useCallback<OnConnectEnd>(
    (_event, connectionState) => {
      // Soltar no vazio não é recusa; gesto aprovado já foi tratado acima.
      // `FinalConnectionState` omite `inProgress` dos dois ramos, então o
      // discriminador de "sobre um handle" é `toHandle`.
      if (connectionState.isValid !== false) return;
      if (!connectionState.fromHandle || !connectionState.toHandle) return;

      // A regra depende da direção e a lib normaliza o gesto (arrastar a
      // partir de um handle de entrada inverte origem/destino).
      const { fromHandle, toHandle } = connectionState;
      const [source, target] =
        fromHandle.type === "source" ? [fromHandle, toHandle] : [toHandle, fromHandle];

      const validation = validateConnection(
        {
          source: source.nodeId,
          sourceHandle: source.id,
          target: target.nodeId,
          targetHandle: target.id,
        },
        nodes,
        edges,
      );

      if (!validation.ok) setFeedback(validation.reason);
    },
    [nodes, edges],
  );

  const hasSelection = nodes.some((node) => node.selected) || edges.some((edge) => edge.selected);
  const hasChanges = nodes.length > 0 || edges.length > 0;

  const handleRemoveSelection = useCallback(() => {
    const nodeIds = nodes.filter((node) => node.selected).map((node) => node.id);
    const edgeIds = edges.filter((edge) => edge.selected).map((edge) => edge.id);
    if (nodeIds.length === 0 && edgeIds.length === 0) return;

    const result = removeElements({ nodeIds, edgeIds }, nodes, edges);
    setNodes(result.nodes);
    setEdges(result.edges);
    // Sem `setFeedback` aqui: o efeito acima anuncia o delta real de
    // elementos, traduzido por ação do usuário, e recoloca o foco.
  }, [nodes, edges, setNodes, setEdges]);

  return (
    <div className="flex min-h-0 flex-1">
      <NodeLibrary open={libraryOpen} onClose={onCloseLibrary} onAddNode={handleAddNode} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Barra do workspace: aviso de alteração não salva, feedback de tela
            (aria-live) e remoção primária da seleção. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border py-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
            {hasChanges ? (
              <p className="text-xs text-foreground-muted">
                Alterações nesta etapa não são salvas.
              </p>
            ) : null}
            <p role="status" aria-live="polite" className="text-xs text-foreground-secondary">
              {feedback ?? ""}
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            disabled={!hasSelection}
            onClick={handleRemoveSelection}
            className="shrink-0"
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
            Remover
          </Button>
        </div>

        {/*
          Wrapper do canvas com `tabIndex={-1}`: ponto de referência do foco
          depois de uma remoção (ver o efeito acima). Fora da ordem de Tab,
          sem efeito no layout — o `EditorCanvas` segue montado igual.
        */}
        <div ref={canvasAreaRef} tabIndex={-1} className="relative min-h-0 flex-1">
          <EditorCanvas
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onConnectEnd={handleConnectEnd}
            isValidConnection={isValidConnection}
          />
        </div>
      </div>

      {/* Painel de configuração: coluna direita (drawer abaixo de lg). Último
          filho do flex row para não deslocar a biblioteca/canvas. */}
      <NodePropertiesPanel
        nodes={nodes}
        onUpdateConfig={handleUpdateConfig}
        open={propertiesOpen}
        onClose={onCloseProperties}
      />
    </div>
  );
}
