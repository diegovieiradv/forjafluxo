import type { Edge, Node } from "@xyflow/react";
import { ArrowLeftRight, GitBranch, Globe, Play, type LucideIcon } from "lucide-react";

/**
 * Tipos dos nós do editor: catálogo visual (bloco do canvas) + forma dos dados
 * de CONFIGURAÇÃO de cada tipo.
 *
 * A configuração vive em `node.data` e é persistida pela ponte de
 * serialização (`graph-persistence.ts`); credenciais seguem fora de escopo.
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

/* -------------------------------------------------------------------------- */
/*  Configuração dos nós                                                      */
/* -------------------------------------------------------------------------- */

/** Tamanho máximo de um texto curto (nome exibido do nó). */
export const MAX_FIELD_LENGTH = 200;

/** Tamanho máximo de um texto longo (descrição). */
export const MAX_VALUE_LENGTH = 500;

/** Máximo de cabeçalhos em uma requisição HTTP. */
export const MAX_HEADER_COUNT = 50;

/** Timeout padrão de uma requisição HTTP, em milissegundos. */
export const DEFAULT_TIMEOUT_MS = 30_000;

/** Timeout máximo aceito, em milissegundos (5 minutos). */
export const MAX_TIMEOUT_MS = 300_000;

/** Métodos HTTP aceitos nas configurações que chamam uma URL. */
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Lista na ordem de exibição dos selects de método HTTP. */
export const HTTP_METHODS: readonly HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

/** Operadores de comparação do nó Condição. */
export type ConditionOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "greater_than"
  | "less_than";

/** Lista na ordem de exibição do select de operador. */
export const CONDITION_OPERATORS: readonly ConditionOperator[] = [
  "equals",
  "not_equals",
  "contains",
  "greater_than",
  "less_than",
];

/** Par chave/valor de um cabeçalho HTTP customizado. */
export type HeaderPair = { key: string; value: string };

/**
 * Campos de UI/Validação que NÃO são persistidos no backend.
 * São transitentos e adicionados dinamicamente após validação.
 */
export interface FlowNodeValidationData {
  /** Contagem de erros vinculados a este nó (apenas para UI). */
  validationErrors?: number;
  /** Contagem de avisos vinculados a este nó (apenas para UI). */
  validationWarnings?: number;
}

/*
 * Os membros do union são `type` aliases (e não `interface`): só aliases de
 * objeto recebem implicit index signature, que é o que permite `FlowNodeData`
 * satisfazer a constraint `Record<string, unknown>` de `Node` do XYFlow.
 */
export type ManualTriggerConfig = {
  type: "manualTrigger";
  label: string;
  description?: string;
  // Campos de validação transitentes
  validationErrors?: number;
  validationWarnings?: number;
};

export type WebhookTriggerConfig = {
  type: "webhookTrigger";
  label: string;
  description?: string;
  httpMethod: HttpMethod;
  // Campos de validação transitentes
  validationErrors?: number;
  validationWarnings?: number;
};

export type HttpRequestConfig = {
  type: "httpRequest";
  label: string;
  url: string;
  httpMethod: HttpMethod;
  timeoutMs: number;
  headers: HeaderPair[];
  // Campos de validação transitentes
  validationErrors?: number;
  validationWarnings?: number;
};

export type ConditionConfig = {
  type: "condition";
  label: string;
  description?: string;
  field: string;
  operator: ConditionOperator;
  value: string;
  // Campos de validação transitentes
  validationErrors?: number;
  validationWarnings?: number;
};

/**
 * Dados do nó: union discriminada por `type`, com o MESMO valor gravado em
 * `node.type` — o discriminador permite narrowing em runtime no painel e na
 * validação, sem casts.
 *
 * Campos `validationErrors` e `validationWarnings` são OPCIONAIS e TRANSIENTES:
 * são adicionados após validação e NÃO persistidos no backend.
 */
export type FlowNodeData =
  | ManualTriggerConfig
  | WebhookTriggerConfig
  | HttpRequestConfig
  | ConditionConfig;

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