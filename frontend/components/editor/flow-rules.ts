import type { XYPosition } from "@xyflow/react";
import {
  CONNECTION_COMPATIBILITY,
  FLOW_NODE_CATALOG,
  TRIGGER_TYPES,
  type FlowEdge,
  type FlowNode,
  type FlowNodeType,
} from "./flow-node-types";

/**
 * Regras do grafo em FUNÇÕES PURAS: sem React, sem DOM, sem storage, sem rede.
 *
 * Manter a lógica separada dos componentes permite testar as regras em Node puro
 * (o ambiente de teste do projeto não tem jsdom) e garante que o editor nunca
 * dependa de uma API que ainda não existe.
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
 * @param type tipo do catálogo — define o rótulo de `data.label`.
 * @param position coordenada no espaço do canvas.
 * @param id opcional; sem ele usa `crypto.randomUUID()`.
 */
export function createNode(type: FlowNodeType, position: XYPosition, id?: string): FlowNode {
  return {
    id: id ?? crypto.randomUUID(),
    type,
    position: { x: position.x, y: position.y },
    data: { label: FLOW_NODE_CATALOG[type].label },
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
