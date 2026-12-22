"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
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
import { saveGraph } from "@/lib/api/endpoints";
import { toFriendlyError } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { EditorCanvas, type FitViewOpts } from "./editor-canvas";
import { NodeLibrary } from "./node-library";
import { NodePropertiesPanel } from "./node-properties-panel";
import {
  createNode,
  describeRemoval,
  nextNodePosition,
  removeElements,
  updateNodeConfig,
  validateConnection,
  type NodeConfigPatch,
} from "./flow-rules";
import type { FlowEdge, FlowNode, FlowNodeType } from "./flow-node-types";
import {
  computeNodeValidationCounts,
  graphSnapshot,
  serializeGraph,
  type DeserializedGraph,
} from "./graph-persistence";
import { selectOnlyNode } from "./node-navigation";
import { WorkflowValidationSection } from "./workflow-validation-section";
import {
  useWorkflowValidation,
} from "./use-workflow-validation";

/** Estado de persistência que o workspace empurra para a página (header). */
export interface EditorSaveStatus {
  /** Há alterações de conteúdo desde o último load/save. */
  dirty: boolean;
  /** Gravação em andamento. */
  saving: boolean;
}

interface EditorWorkspaceProps {
  /** Drawer da biblioteca aberto (só tem efeito abaixo de `lg`). */
  libraryOpen: boolean;
  /** Fecha o drawer sem tocar no estado do cabeçalho. */
  onCloseLibrary: () => void;
  /** Drawer do painel de configuração aberto (só tem efeito abaixo de `lg`). */
  propertiesOpen: boolean;
  /** Fecha o painel sem tocar no estado do cabeçalho. */
  onCloseProperties: () => void;
  /** Workflow dono da versão editada (caminho da API de grafo). */
  workflowId: string;
  /** Versão DRAFT aberta no editor. */
  versionId: string;
  /**
   * Grafo carregado da API; monta o estado inicial do canvas. Inclui a
   * contagem de descartes da desserialização (elementos do backend que o
   * editor não suporta e que um save silenciosamente perderia — ver I2).
   */
  initialGraph: DeserializedGraph;
  /** Empurra `{ dirty, saving }` para a página (que alimenta o header). */
  onPersistenceChange: (state: EditorSaveStatus) => void;
  /** Preenchido com o handler de save; a página dispara pelo botão do header. */
  saveRequestRef: RefObject<(() => void) | null>;
}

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
 * PERSISTÊNCIA: o grafo chega pronto (`initialGraph`, carregado pela página) e
 * sai via `saveGraph` (POST que substitui o grafo inteiro da versão). O estado
 * de "não salvo" é um snapshot do conteúdo persistível — ver `graphSnapshot`.
 *
 * Importado dinamicamente com `ssr: false` na página da rota — o canvas é uma
 * superfície de DOM pura e só é montado no browser.
 */
export function EditorWorkspace({
  libraryOpen,
  onCloseLibrary,
  propertiesOpen,
  onCloseProperties,
  workflowId,
  versionId,
  initialGraph,
  onPersistenceChange,
  saveRequestRef,
}: EditorWorkspaceProps) {
  const [nodes, setNodes, onNodesChangeBase] = useNodesState<FlowNode>(initialGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>(initialGraph.edges);
  const [feedback, setFeedback] = useState<string | null>(null);
  /**
   * Alvo estável do foco programático depois de uma remoção (ver o efeito
   * abaixo). É o wrapper do canvas, montado na árvore enquanto o editor
   * existir — diferente do nó excluído ou do botão "Remover", que fica
   * desabilitado quando a seleção acaba.
   */
  const canvasAreaRef = useRef<HTMLDivElement>(null);

  /*
   * Persistência: o snapshot é capturado no load (e de novo a cada save
   * bem-sucedido); `dirty` compara o snapshot ATUAL com o último confirmado.
   * Flags de UI (selected, medições) ficam de fora — ver `graphSnapshot`.
   */
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    graphSnapshot(initialGraph.nodes, initialGraph.edges),
  );
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  /**
   * Descartes da desserialização ainda não confirmados por um save. Enquanto
   * houver, o save pede confirmação explícita — sem isso, gravar o grafo
   * atual SUBSTITUI o do backend e torna os descartes definitivos e invisíveis.
   * Zera depois de um save bem-sucedido (a partir daí o servidor já reflete
   * o estado do editor).
   */
  const [pendingDiscards, setPendingDiscards] = useState(initialGraph.discards);
  /** Trava de double-click: o botão do header fica disabled, mas a ref não. */
  const savingRef = useRef(false);

  const currentSnapshot = useMemo(
    () => graphSnapshot(nodes, edges),
    [nodes, edges],
  );
  const dirty = currentSnapshot !== savedSnapshot;

  /*
   * Estado de validação via hook - gerenciado separadamente do savedSnapshot.
   * O hook usa validationSnapshotRef para comparar com o snapshot no momento
   * da validação, não com o savedSnapshot.
   */
  const { validationState, handleValidate } = useWorkflowValidation({
    workflowId,
    versionId,
    nodes,
    edges,
  });

  /*
   * Aplica contadores de validação aos nós quando há resultados.
   * Não invalida o snapshot porque validationErrors/Warnings não são persistidos.
   */
  useEffect(() => {
    if (validationState.status === "results" || validationState.status === "success") {
      const counters = computeNodeValidationCounts(validationState.result);
      setNodes((current) =>
        current.map((node) => {
          const counts = counters.get(node.id);
          if (counts) {
            return {
              ...node,
              data: {
                ...node.data,
                validationErrors: counts.errors,
                validationWarnings: counts.warnings,
              },
            };
          }
          /*
           * Nó sem issues vinculados nesta validação: remove os contadores da
           * validação anterior (mesmo padrão do branch idle) — sem isso o badge
           * antigo nunca seria limpo e persistiria até uma invalidação.
           */
          if (
            !("validationErrors" in node.data) &&
            !("validationWarnings" in node.data)
          ) {
            return node;
          }
          const restData = { ...(node.data as Record<string, unknown>) };
          delete restData.validationErrors;
          delete restData.validationWarnings;
          return {
            ...node,
            data: restData as FlowNode["data"],
          };
        }),
      );
    } else if (validationState.status === "idle") {
      // Limpa os contadores quando volta ao estado idle
      setNodes((current) => {
        // Only map if there are validation fields to remove
        if (!current.some((n) => "validationErrors" in n.data || "validationWarnings" in n.data)) {
          return current;
        }
        return current.map((node) => {
          const restData = { ...(node.data as Record<string, unknown>) };
          delete restData.validationErrors;
          delete restData.validationWarnings;
          return {
            ...node,
            data: restData as FlowNode["data"],
          };
        });
      });
    }
  }, [validationState, setNodes]);

  /*
   * Empurra o estado de persistência para a página (que liga o botão do
   * header). Roda só quando `dirty`/`saving` mudam: o callback é estável e o
   * objeto novo só chega quando o conteúdo do estado realmente difere.
   */
  useEffect(() => {
    onPersistenceChange({ dirty, saving });
  }, [onPersistenceChange, dirty, saving]);

  /*
   * Aviso de navegação com alterações não salvas. `preventDefault` é o sinal
   * moderno; `returnValue` continua exigido por Chrome/Firefox para exibir o
   * diálogo. Só arma enquanto houver alteração real de conteúdo.
   */
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /*
   * Flash "Salvo" por ~3s depois de um save bem-sucedido. O efeito SÓ agenda
   * o recolhimento (setTimeout é o sistema externo); o acionamento acontece
   * em `handleSave`, junto com `savedAt` — evita setState síncrono no effect.
   */
  const [showSaved, setShowSaved] = useState(false);
  useEffect(() => {
    if (savedAt === null) return;
    const timer = window.setTimeout(() => setShowSaved(false), 3000);
    return () => window.clearTimeout(timer);
  }, [savedAt]);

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
     * embrulhandora ganha `tabIndex`. Só roda quando algo realmente saiu, e a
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
   * Navega até um nó específico: seleciona-o e centraliza a visualização.
   */
  const reactFlowInstanceRef = useRef<{ fitView: (opts?: FitViewOpts) => void } | null>(null);
  const setReactFlowInstance = useCallback((instance: { fitView: (opts?: FitViewOpts) => void }) => {
    reactFlowInstanceRef.current = instance;
  }, []);

  const handleNavigateToNode = useCallback(
    (nodeId: string) => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;

      // Seleciona apenas este nó usando a função pura de navegação
      setNodes((current) => {
        const updated = selectOnlyNode(current, nodeId);
        // selectOnlyNode retorna null se não encontrou, ou o próprio array se já estava correto
        return updated ?? current;
      });

      // Centraliza via React Flow instance
      if (reactFlowInstanceRef.current) {
        reactFlowInstanceRef.current.fitView({ nodes: [node], duration: 300 });
      }
    },
    [nodes, setNodes],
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
            // UUID como nos nós: o backend guarda os ids como UUID e o formato
            // legado `e_src_tgt` (helpers `createEdgeId`) não sobreviveria à
            // persistência. A duplicidade é rejeitada pelos CAMPOS em
            // `validateConnection`, não pelo formato do id.
            id: crypto.randomUUID(),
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

  /**
   * Grava o grafo inteiro da versão (POST substitui tudo). O snapshot é
   * capturado NO MOMENTO DO PEDIDO: se o usuário continuar editando durante a
   * requisição, o `dirty` volta a acender sozinho e nada se perde.
   *
   * Descartes da desserialização ainda pendentes exigem confirmação: o POST
   * substitui o grafo inteiro, então gravar sem avisar tornaria o descarte
   * definitivo e invisível para o usuário.
   */
  const handleSave = useCallback(async (): Promise<void> => {
    if (savingRef.current) return;

    const discardedTotal = pendingDiscards.nodes + pendingDiscards.edges;
    if (discardedTotal > 0) {
      const elements = discardedTotal === 1 ? "1 elemento" : `${discardedTotal} elementos`;
      const verb = discardedTotal === 1 ? "será descartado" : "serão descartados";
      const confirmed = window.confirm(
        `O grafo carregado contém ${elements} que este editor não suporta ` +
          `(tipo de nó desconhecido ou conexão órfã). ${elements} ${verb} ao salvar — ` +
          `a gravação substitui o grafo inteiro da versão. Continuar?`,
      );
      if (!confirmed) return;
    }

    savingRef.current = true;
    const snapshotAtRequest = graphSnapshot(nodes, edges);
    setSaving(true);
    setSaveError(null);

    try {
      await saveGraph(workflowId, versionId, serializeGraph(versionId, nodes, edges));
      setSavedSnapshot(snapshotAtRequest);
      setPendingDiscards({ nodes: 0, edges: 0 });
      setSavedAt(Date.now());
      setShowSaved(true);
      setFeedback(null);
    } catch (cause) {
      setSaveError(toFriendlyError(cause));
    } finally {
      setSaving(false);
      savingRef.current = false;
    }
  }, [nodes, edges, workflowId, versionId, pendingDiscards]);

  // O botão de salvar mora no header (página), fora desta árvore: a ref é o
  // canal estável entre os dois — sem prop-drilling de callback pelo layout.
  useEffect(() => {
    saveRequestRef.current = handleSave;
    return () => {
      saveRequestRef.current = null;
    };
  }, [handleSave, saveRequestRef]);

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
        {/* Barra do workspace: aviso de descartes pendentes (I2), aviso de
            alteração não salva, feedback de tela (aria-live), erro de gravação
            (role=alert) e remoção primária da seleção. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border py-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
            {pendingDiscards.nodes + pendingDiscards.edges > 0 ? (
              <p className="text-xs text-warning">
                {pendingDiscards.nodes + pendingDiscards.edges === 1
                  ? "1 elemento do grafo carregado não é suportado por este editor e será descartado ao salvar."
                  : `${pendingDiscards.nodes + pendingDiscards.edges} elementos do grafo carregado não são suportados por este editor e serão descartados ao salvar.`}
              </p>
            ) : null}
            {dirty ? (
              <p className="text-xs text-foreground-muted">
                Alterações não salvas — use Salvar no cabeçalho para persistir.
              </p>
            ) : null}
            <p role="status" aria-live="polite" className="text-xs text-foreground-secondary">
              {feedback ?? (showSaved ? "Salvo" : "")}
            </p>
            {saveError ? (
              <p role="alert" className="text-xs text-error">
                {saveError}
              </p>
            ) : null}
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
            onInit={setReactFlowInstance}
          />
        </div>

        {/*
          Seção de validação (Modelo D Híbrido): filha da coluna vertical,
          imediatamente ABAIXO do canvas. A raiz é uma flex ROW — como quarta
          filha com `w-full` (flex-basis 100% no eixo principal) ela consumia
          toda a largura e colapsava a coluna do canvas para 0px.
        */}
        <section className="border-t border-border bg-surface px-4 py-3 lg:pl-0">
          <WorkflowValidationSection
            status={validationState.status}
            result={validationState.result}
            networkError={validationState.networkError}
            onValidate={handleValidate}
            onNavigateToNode={handleNavigateToNode}
          />
        </section>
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