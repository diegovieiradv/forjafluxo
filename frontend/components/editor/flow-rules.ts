import type { XYPosition } from "@xyflow/react";
import {
  CONDITION_OPERATORS,
  CONNECTION_COMPATIBILITY,
  DEFAULT_TIMEOUT_MS,
  FLOW_NODE_CATALOG,
  HTTP_METHODS,
  MAX_FIELD_LENGTH,
  MAX_HEADER_COUNT,
  MAX_TIMEOUT_MS,
  MAX_VALUE_LENGTH,
  TRIGGER_TYPES,
  type ConditionOperator,
  type FlowEdge,
  type FlowNode,
  type FlowNodeData,
  type FlowNodeType,
  type HeaderPair,
  type HttpMethod,
} from "./flow-node-types";

/**
 * Regras do grafo em FUNÇÕES PURAS: sem React, sem DOM, sem storage, sem rede.
 *
 * Manter a lógica separada dos componentes permite testar as regras em Node puro
 * (o ambiente de teste do projeto não tem jsdom). A rede e a serialização do
 * grafo vivem em `lib/api/endpoints` e `graph-persistence.ts` — nunca aqui.
 */

/**
 * Forma mínima aceita na validação. `Connection` do XYFlow e `Edge` do projeto
 * são ambos compatíveis, então o mesmo predicado serve para `onConnect` e para
 * `isValidConnection` (que recebe os dois formatos).
 */
export interface ConnectionLike {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

/** Resultado de uma validação: ou passa, ou passa o motivo PT-BR para exibir. */
export type ConnectionValidation = { ok: true } | { ok: false; reason: string };

/**
 * Cria um nó completo e já selecionado (o nó recém-adicionado é o foco da
 * próxima ação do usuário).
 *
 * @param type tipo do catálogo — define os dados iniciais via `getDefaultConfig`.
 * @param position coordenada no espaço do canvas.
 * @param id opcional; sem ele usa `crypto.randomUUID()`.
 */
export function createNode(type: FlowNodeType, position: XYPosition, id?: string): FlowNode {
  return {
    id: id ?? crypto.randomUUID(),
    type,
    position: { x: position.x, y: position.y },
    data: getDefaultConfig(type),
    selected: true,
  };
}

/**
 * Posição inicial determinística para o `count`-ésimo nó, em grade com wrap de
 * 5 colunas. Depende só do índice (não do viewport nem do DOM), então o
 * posicionamento é reproduzível em teste e o nó nunca nasce fora da área
 * visível num canvas zerado.
 */
export function nextNodePosition(count: number): XYPosition {
  return {
    x: 80 + (count % 5) * 260,
    y: 80 + Math.floor(count / 5) * 160,
  };
}

/**
 * Id determinístico para uma conexão: o mesmo par origem/destino sempre gera o
 * mesmo id, o que dá detecção de duplicidade barata e estável entre renders.
 * Handles nulos viram string vazia para manter o formato único.
 *
 * O canvas já NÃO usa este formato para arestas novas: `handleConnect` gera
 * `crypto.randomUUID()`, porque o backend guarda os ids como UUID. A função
 * permanece como utilitário determinístico (testado) — a duplicidade de
 * conexão é rejeitada pelos campos em `validateConnection`, não pelo id.
 */
export function createEdgeId(
  source: string,
  sourceHandle: string | null | undefined,
  target: string,
  targetHandle: string | null | undefined,
): string {
  return `e_${source}_${sourceHandle ?? ""}_${target}_${targetHandle ?? ""}`;
}

/**
 * Narrowing do tipo de nó para o union do catálogo.
 *
 * Em compile time `FlowNode["type"]` JÁ é `FlowNodeType`, então nenhum cast é
 * necessário — este guard existe para o RUNTIME: um objeto vindo de fora
 * (storage/API numa etapa futura) pode trazer um string fora do catálogo e a
 * checagem de pertencimento rejeita isso antes de indexar os Records, em vez
 * de depender de um lookup acidental (uma chave herdada de `Object.prototype`,
 * como `"constructor"`, passaria num `in` simples e quebraria a validação).
 */
function isFlowNodeType(value: string): value is FlowNodeType {
  return Object.hasOwn(FLOW_NODE_CATALOG, value);
}

/**
 * Valida uma conexão candidata.
 *
 * Ordem das regras:
 *   1. self-loop;
 *   2. duplicidade;
 *   3. existência dos nós (avaliada antes das regras de tipo porque elas
 *      precisam ler o tipo de cada nó — para nós existentes o resultado é o
 *      mesmo de checá-la por último);
 *   4. alvo ser gatilho;
 *   5. tipos pertencentes ao catálogo (narrowing em runtime, sem cast);
 *   6. matriz de compatibilidade de tipos.
 */
export function validateConnection(
  connection: ConnectionLike,
  nodes: FlowNode[],
  edges: FlowEdge[],
): ConnectionValidation {
  if (connection.source === connection.target) {
    return { ok: false, reason: "Não é possível conectar um nó a ele mesmo." };
  }

  // Comparação pelos campos (e não pelo id) para rejeitar duplicidade mesmo em
  // aresta criada por outro caminho.
  const duplicate = edges.some(
    (edge) =>
      edge.source === connection.source &&
      edge.target === connection.target &&
      (edge.sourceHandle ?? null) === (connection.sourceHandle ?? null) &&
      (edge.targetHandle ?? null) === (connection.targetHandle ?? null),
  );
  if (duplicate) {
    return { ok: false, reason: "Esta conexão já existe." };
  }

  const sourceNode = nodes.find((node) => node.id === connection.source);
  const targetNode = nodes.find((node) => node.id === connection.target);
  if (!sourceNode || !targetNode) {
    return { ok: false, reason: "Nó de origem ou destino não encontrado." };
  }

  // Sem cast: `TRIGGER_TYPES.includes` já aceita o union de `node.type`.
  // Tipo desconhecido não é gatilho e cai na rejeição logo abaixo.
  if (TRIGGER_TYPES.includes(targetNode.type)) {
    return { ok: false, reason: "Gatilhos não recebem conexões de entrada." };
  }

  // Narrowing explícito no lugar dos casts `as FlowNodeType`: o union é
  // garantido em compile time e, em runtime, um tipo fora do catálogo continua
  // REJEITADO aqui com a mesma mensagem que a matriz usaria.
  if (!isFlowNodeType(sourceNode.type) || !isFlowNodeType(targetNode.type)) {
    return { ok: false, reason: "Estes tipos não podem ser conectados." };
  }

  const allowedTargets = CONNECTION_COMPATIBILITY[sourceNode.type];
  if (!allowedTargets?.includes(targetNode.type)) {
    return { ok: false, reason: "Estes tipos não podem ser conectados." };
  }

  return { ok: true };
}

/**
 * Remove nós e arestas de forma imutável: apaga os nós pedidos, TODAS as arestas
 * incidentes a eles (nos dois sentidos) e as arestas pedidas. As entradas nunca
 * são modificadas — o chamador decide quando trocar o estado.
 */
export function removeElements(
  selection: { nodeIds: readonly string[]; edgeIds: readonly string[] },
  nodes: FlowNode[],
  edges: FlowEdge[],
): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const removedNodeIds = new Set(selection.nodeIds);
  const removedEdgeIds = new Set(selection.edgeIds);

  return {
    nodes: nodes.filter((node) => !removedNodeIds.has(node.id)),
    edges: edges.filter(
      (edge) =>
        !removedEdgeIds.has(edge.id) &&
        !removedNodeIds.has(edge.source) &&
        !removedNodeIds.has(edge.target),
    ),
  };
}

/**
 * Mensagem PT-BR do feedback de remoção, contada POR AÇÃO do usuário.
 *
 * O delta nós+arestas é o dado bruto (e é ele que mantém o anti-double-count:
 * o React Flow já emite a remoção das arestas incidentes junto com a dos nós),
 * mas anunciar a soma confundiria quem ouve: excluir 1 nó com 1 conexão é UMA
 * ação do usuário, não "2 itens removidos". Por isso o nó lidera a frase e as
 * conexões do mesmo gesto entram como sufixo entre parênteses — e saem da
 * mensagem quando não houver nenhuma. Só quando a ação não derrubou nenhum nó
 * é que a conexão vira o assunto.
 *
 * Exemplos:
 *   describeRemoval(1, 0) -> "Nó removido"
 *   describeRemoval(1, 1) -> "Nó removido (1 conexão removida)"
 *   describeRemoval(2, 3) -> "2 nós removidos (3 conexões removidas)"
 *   describeRemoval(0, 1) -> "Conexão removida"
 *   describeRemoval(0, 2) -> "2 conexões removidas"
 *   describeRemoval(0, 0) -> null   (nada saiu: sem feedback e sem mover foco)
 *
 * @param removedNodes delta de nós desde a contagem anterior (negativo = adição).
 * @param removedEdges delta de arestas desde a contagem anterior (negativo = adição).
 */
export function describeRemoval(removedNodes: number, removedEdges: number): string | null {
  // Adicionar, arrastar e selecionar não geram feedback de remoção — deltas
  // negativos (adição) caem aqui junto com o caso "nada mudou".
  if (removedNodes <= 0 && removedEdges <= 0) return null;

  // Sem nó na ação: a conexão é o ASSUNTO da frase (singular sem numeral).
  if (removedNodes <= 0) {
    return removedEdges === 1 ? "Conexão removida" : `${removedEdges} conexões removidas`;
  }

  const nodeText = removedNodes === 1 ? "Nó removido" : `${removedNodes} nós removidos`;
  if (removedEdges <= 0) return nodeText;

  // Com nó, as conexões do mesmo gesto viram SUFIXO entre parênteses — é
  // aqui que o numeral ("1 conexão removida") faz sentido.
  const connections =
    removedEdges === 1 ? "1 conexão removida" : `${removedEdges} conexões removidas`;
  return `${nodeText} (${connections})`;
}

/**
 * Estado inicial do grafo: sempre vazio. Nada é carregado de storage, de API ou
 * de template nesta etapa — recarregar a página zera o canvas.
 */
export function createInitialGraph(): { nodes: FlowNode[]; edges: FlowEdge[] } {
  return { nodes: [], edges: [] };
}

/* -------------------------------------------------------------------------- */
/*  Configuração dos nós                                                      */
/* -------------------------------------------------------------------------- */

/** Erros de validação por campo, na chave usada pelo painel (ex.: `"headers.0.key"`). */
export type FieldErrors = Record<string, string>;

/** Resultado da validação de configuração: ou passa, ou traz os erros por campo. */
export type NodeConfigValidation = { ok: true } | { ok: false; errors: FieldErrors };

/** Patch de configuração: qualquer membro do union, SEM o discriminador `type`. */
export type NodeConfigPatch = {
  [K in FlowNodeType]: Partial<Omit<Extract<FlowNodeData, { type: K }>, "type">>;
}[FlowNodeType];

/*
 * "Input types": a validação recebe o valor bruto do formulário, que pode
 * carregar uma string fora do enum (o `select` impede, mas o estado do React
 * Flow ainda não re-renderizou). Os enums entram como `string` de propósito —
 * a checagem de pertencimento acontece em runtime — e o discriminador continua
 * literal para o narrowing em runtime. Já `validateNodeConfig` mantém o union
 * estrito, porque o painel só chama com dados tipados.
 */
export interface ManualTriggerInput {
  type: "manualTrigger";
  label: string;
  description?: string;
}

export interface WebhookTriggerInput {
  type: "webhookTrigger";
  label: string;
  description?: string;
  httpMethod: string;
}

export interface HttpRequestInput {
  type: "httpRequest";
  label: string;
  url: string;
  httpMethod: string;
  timeoutMs: number;
  headers: readonly HeaderPair[];
}

export interface ConditionInput {
  type: "condition";
  label: string;
  description?: string;
  field: string;
  operator: string;
  value: string;
}

/** Narrowing em runtime dos enums: rejeita o que não está na lista oficial. */
function isHttpMethod(value: string): value is HttpMethod {
  return (HTTP_METHODS as readonly string[]).includes(value);
}

function isConditionOperator(value: string): value is ConditionOperator {
  return (CONDITION_OPERATORS as readonly string[]).includes(value);
}

/** Regras compartilhadas: nome obrigatório com limite + descrição opcional limitada. */
function validateLabelAndDescription(label: string, description?: string): FieldErrors {
  const errors: FieldErrors = {};

  if (label.trim() === "") {
    errors.label = "Informe um nome para exibir.";
  } else if (label.length > MAX_FIELD_LENGTH) {
    errors.label = `O nome deve ter no máximo ${MAX_FIELD_LENGTH} caracteres.`;
  }

  if (description !== undefined && description.length > MAX_VALUE_LENGTH) {
    errors.description = `A descrição deve ter no máximo ${MAX_VALUE_LENGTH} caracteres.`;
  }

  return errors;
}

/** Configuração válida do Gatilho Manual: apenas nome + descrição. */
export function validateManualTriggerConfig(config: ManualTriggerInput): FieldErrors {
  return validateLabelAndDescription(config.label, config.description);
}

/** Configuração válida do Gatilho Webhook: nome + descrição + método HTTP válido. */
export function validateWebhookTriggerConfig(config: WebhookTriggerInput): FieldErrors {
  const errors = validateLabelAndDescription(config.label, config.description);

  if (!isHttpMethod(config.httpMethod)) {
    errors.httpMethod = "Selecione um método HTTP válido.";
  }

  return errors;
}

/**
 * Configuração válida da Requisição HTTP: nome, URL opcional com esquema
 * http(s), método válido, timeout inteiro dentro do limite, no máximo
 * `MAX_HEADER_COUNT` headers e chave obrigatória quando o valor é preenchido.
 */
export function validateHttpRequestConfig(config: HttpRequestInput): FieldErrors {
  const errors = validateLabelAndDescription(config.label);

  const url = config.url.trim();
  if (url !== "" && !/^https?:\/\//i.test(config.url)) {
    errors.url = "A URL deve começar com http:// ou https://.";
  }

  if (!isHttpMethod(config.httpMethod)) {
    errors.httpMethod = "Selecione um método HTTP válido.";
  }

  if (
    !Number.isInteger(config.timeoutMs) ||
    config.timeoutMs <= 0 ||
    config.timeoutMs > MAX_TIMEOUT_MS
  ) {
    errors.timeoutMs = `O timeout deve ser um número inteiro entre 1 e ${MAX_TIMEOUT_MS} ms.`;
  }

  if (config.headers.length > MAX_HEADER_COUNT) {
    errors.headers = `O número máximo de headers é ${MAX_HEADER_COUNT}.`;
  } else {
    config.headers.forEach((header, index) => {
      if (header.value.trim() !== "" && header.key.trim() === "") {
        errors[`headers.${index}.key`] = "Informe a chave do header quando houver valor.";
      }
    });
  }

  return errors;
}

/** Configuração válida da Condição: nome + descrição + campo e operador preenchidos. */
export function validateConditionConfig(config: ConditionInput): FieldErrors {
  const errors = validateLabelAndDescription(config.label, config.description);

  if (config.field.trim() === "") {
    errors.field = "Informe o campo a avaliar.";
  }

  if (!isConditionOperator(config.operator)) {
    errors.operator = "Selecione um operador válido.";
  }

  return errors;
}

function toValidation(errors: FieldErrors): NodeConfigValidation {
  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors };
}

/**
 * Valida a configuração COMPLETA de um nó, por tipo. Sem `default` no switch:
 * um tipo novo no union quebra o build até a validação correspondente existir.
 */
export function validateNodeConfig(config: FlowNodeData): NodeConfigValidation {
  switch (config.type) {
    case "manualTrigger":
      return toValidation(validateManualTriggerConfig(config));
    case "webhookTrigger":
      return toValidation(validateWebhookTriggerConfig(config));
    case "httpRequest":
      return toValidation(validateHttpRequestConfig(config));
    case "condition":
      return toValidation(validateConditionConfig(config));
  }
}

/** Configuração padrão por tipo, com objetos/arrays frescos a cada chamada. */
function buildDefaultConfig(type: FlowNodeType): FlowNodeData {
  const label = FLOW_NODE_CATALOG[type].label;

  switch (type) {
    case "manualTrigger":
      return { type: "manualTrigger", label, description: "" };
    case "webhookTrigger":
      return { type: "webhookTrigger", label, description: "", httpMethod: "POST" };
    case "httpRequest":
      return {
        type: "httpRequest",
        label,
        url: "",
        httpMethod: "GET",
        timeoutMs: DEFAULT_TIMEOUT_MS,
        headers: [],
      };
    case "condition":
      return { type: "condition", label, description: "", field: "", operator: "equals", value: "" };
  }
}

/**
 * Configuração inicial do nó recém-criado, tipada pelo próprio tipo pedido.
 *
 * O cast é a única saída possível do `buildDefaultConfig` (que devolve o union
 * inteiro): em runtime o switch garante que o objeto tem exatamente o
 * discriminador pedido, e em compile time o `Extract` estreita o union ao
 * membro correspondente.
 */
export function getDefaultConfig<T extends FlowNodeType>(
  type: T,
): Extract<FlowNodeData, { type: T }> {
  return buildDefaultConfig(type) as Extract<FlowNodeData, { type: T }>;
}

/**
 * Aplica um patch de configuração de forma imutável, só no nó pedido.
 *
 * Um `nodeId` inexistente devolve o MESMO array (nada mudou), então o chamador
 * pode usar a referência para detectar que não houve alteração. Os demais nós
 * preservam a referência — só o nó alvo ganha um objeto novo.
 */
export function updateNodeConfig(
  nodes: FlowNode[],
  nodeId: string,
  patch: NodeConfigPatch,
): FlowNode[] {
  const target = nodes.find((node) => node.id === nodeId);
  if (!target) return nodes;

  return nodes.map((node) =>
    node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node,
  );
}
