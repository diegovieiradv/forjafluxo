import type { Edge, Node } from "@xyflow/react";
import { ArrowLeftRight, GitBranch, Globe, Play, type LucideIcon } from "lucide-react";

/**
 * Catálogo VISUAL dos nós do editor.
 *
 * Esta etapa modela apenas o bloco que aparece no canvas: tipo estável, rótulo,
 * descrição, categoria, ícone e quais handles o tipo expõe. Configuração,
 * credenciais e persistência ficaram fora de escopo de propósito.
 */

/**
 * Tipos de nó suportados. É o id estável gravado em `node.type` — nunca deve
 * ser renomeado depois que um workflow passar a referenciá-lo.
 */
export type FlowNodeType = "manualTrigger" | "webhookTrigger" | "httpRequest" | "condition";

/** Categoria usada para agrupar/rotular o nó. Sem peso funcional nesta etapa. */
export type FlowNodeCategory = "trigger" | "action" | "logic";

/**
 * IDs literais dos handles. Ficam em constantes porque são gravados na aresta
 * (`sourceHandle`/`targetHandle`) e comparados na validação de conexão.
 */
export const HANDLE_IN = "in";
export const HANDLE_OUT = "out";

/** Dados do nó: por ora somente o rótulo exibido no card e na biblioteca. */
export type FlowNodeData = { label: string };

export type FlowNode = Node<FlowNodeData, FlowNodeType>;
export type FlowEdge = Edge;

export interface FlowNodeDefinition {
  type: FlowNodeType;
  /** Rótulo PT-BR visível na biblioteca e no card do canvas. */
  label: string;
  /** Descrição curta PT-BR, exibida apenas na biblioteca. */
  description: string;
  category: FlowNodeCategory;
  Icon: LucideIcon;
  /** O tipo expõe handle de entrada (lado esquerdo). */
  hasInput: boolean;
  /** O tipo expõe handle de saída (lado direito). */
  hasOutput: boolean;
}

/**
 * Catálogo completo. A distinção entre tipos nunca depende só de cor: sempre
 * há ícone + rótulo de texto; a cor é pista secundária.
 *
 * `condition` tem UMA saída (`out`): os branches true/false só chegam numa
 * etapa posterior (Prompt 15+), então a semântica de bifurcação não é
 * representada aqui.
 */
export const FLOW_NODE_CATALOG: Record<FlowNodeType, FlowNodeDefinition> = {
  manualTrigger: {
    type: "manualTrigger",
    label: "Gatilho Manual",
    description: "Inicia o fluxo por uma ação sua no editor.",
    category: "trigger",
    Icon: Play,
    hasInput: false,
    hasOutput: true,
  },
  webhookTrigger: {
    type: "webhookTrigger",
    label: "Gatilho Webhook",
    description: "Inicia o fluxo quando uma URL é chamada.",
    category: "trigger",
    Icon: Globe,
    hasInput: false,
    hasOutput: true,
  },
  httpRequest: {
    type: "httpRequest",
    label: "Requisição HTTP",
    description: "Chama uma API externa e segue com a resposta.",
    category: "action",
    Icon: ArrowLeftRight,
    hasInput: true,
    hasOutput: true,
  },
  condition: {
    type: "condition",
    label: "Condição",
    description: "Segmente o fluxo conforme uma regra.",
    category: "logic",
    Icon: GitBranch,
    hasInput: true,
    hasOutput: true,
  },
};

/** Ordem de exibição da biblioteca de nós. */
export const FLOW_NODE_TYPES: readonly FlowNodeType[] = [
  "manualTrigger",
  "webhookTrigger",
  "httpRequest",
  "condition",
];

/** Tipos que iniciam o fluxo: não recebem conexão de entrada. */
export const TRIGGER_TYPES: readonly FlowNodeType[] = ["manualTrigger", "webhookTrigger"];

/**
 * Matriz explícita de compatibilidade de conexões: para cada tipo de origem,
 * quais tipos de destino são aceitos. Uma ausência no mapa (ou no array) rejeita
 * a conexão — é mais seguro não autorizar do que autorizar por engano.
 */
export const CONNECTION_COMPATIBILITY: Record<FlowNodeType, readonly FlowNodeType[]> = {
  manualTrigger: ["httpRequest", "condition"],
  webhookTrigger: ["httpRequest", "condition"],
  httpRequest: ["httpRequest", "condition"],
  condition: ["httpRequest", "condition"],
};
