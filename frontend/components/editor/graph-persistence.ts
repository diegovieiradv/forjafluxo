import type { NodeDTO, ValidationResult, WorkflowVersionGraphDataDTO } from "@/lib/api/endpoints";
import {
  FLOW_NODE_CATALOG,
  type FlowEdge,
  type FlowNode,
  type FlowNodeData,
  type FlowNodeType,
} from "./flow-node-types";
import { getDefaultConfig } from "./flow-rules";

/**
 * Ponte de serialização entre o grafo do React Flow e o DTO do backend.
 *
 * FUNÇÕES PURAS: sem React, sem DOM, sem rede — a chamada HTTP fica em
 * `lib/api/endpoints` e a orquestração no workspace. Isso permite testar o
 * contrato de ida/volta em Node puro (mesmo rationale de `flow-rules.ts`).
 */

/** Forma em memória do grafo: o par que circula entre workspace e persistência. */
export interface FlowGraph {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

/** Contagem de elementos descartados na desserialização (ver `deserializeGraph`). */
export interface GraphDiscards {
  /** Nós com `nodeType` fora do catálogo — o canvas não tem card para eles. */
  nodes: number;
  /** Conexões cujo endpoint não sobreviveu ao descarte dos nós. */
  edges: number;
}

/**
 * Grafo desserializado + contagem de descartes. O workspace exibe o aviso e
 * pede confirmação antes do save enquanto houver descarte pendente — depois
 * de um save confirmado, os descartes viram definitivos no servidor e o
 * contador zera.
 */
export interface DeserializedGraph extends FlowGraph {
  discards: GraphDiscards;
}

/*
 * Narrowing do tipo de nó vindo de fora (mesma técnica de `flow-rules.ts`):
 * `Object.hasOwn` em vez de `in` para não aceitar chaves herdadas de
 * `Object.prototype` (ex.: `"constructor"`).
 */
function isFlowNodeType(value: string): value is FlowNodeType {
  return Object.hasOwn(FLOW_NODE_CATALOG, value);
}

/**
 * Config do DTO vira `FlowNodeData` só quando o discriminador bate com o
 * tipo declarado do nó; `null` ou divergência caem nos defaults do catálogo.
 * O cast é a única saída: `config` chega como `Record<string, unknown>` (JSON
 * opaco) e, em runtime, o `type` conferido garante que o objeto é um membro
 * válido do union — `data.type` e `node.type` nunca podem divergir, sob pena
 * do painel montar o formulário do tipo errado.
 */
function toNodeData(nodeDto: NodeDTO, type: FlowNodeType): FlowNodeData {
  if (nodeDto.config !== null && nodeDto.config.type === type) {
    return nodeDto.config as FlowNodeData;
  }
  return getDefaultConfig(type);
}

/**
 * Converte o DTO do backend em nós/arestas do editor.
 *
 * Defensas de runtime (os dados vêm de outro processo e podem estar fora do
 * contrato esperado):
 *  - nó com `nodeType` fora do catálogo é DESCARTADO: o canvas não tem card
 *    para ele e um cast mintaria o union `FlowNodeType`;
 *  - aresta cujo endpoint não existe mais é DESCARTADA (mesmo filtro de
 *    `removeElements`);
 *  - `config` nulo ou com discriminador divergente vira os defaults.
 *
 * O retorno carrega `discards` com a contagem de cada descarte para o
 * workspace sinalizar ao usuário (I2) — sem isso, um save silenciosamente
 * perderia elementos que o backend aceitou gravar.
 */
export function deserializeGraph(dto: WorkflowVersionGraphDataDTO): DeserializedGraph {
  const nodes: FlowNode[] = [];
  let discardedNodes = 0;
  for (const nodeDto of dto.nodes) {
    if (!isFlowNodeType(nodeDto.nodeType)) {
      discardedNodes += 1;
      continue;
    }
    nodes.push({
      id: nodeDto.id,
      type: nodeDto.nodeType,
      position: { x: nodeDto.positionX, y: nodeDto.positionY },
      data: toNodeData(nodeDto, nodeDto.nodeType),
    });
  }

  const present = new Set(nodes.map((node) => node.id));
  const edges: FlowEdge[] = [];
  let discardedEdges = 0;
  for (const connection of dto.connections) {
    if (!present.has(connection.sourceNodeId) || !present.has(connection.targetNodeId)) {
      discardedEdges += 1;
      continue;
    }
    edges.push({
      id: connection.id,
      source: connection.sourceNodeId,
      target: connection.targetNodeId,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle,
    });
  }

  return { nodes, edges, discards: { nodes: discardedNodes, edges: discardedEdges } };
}

/**
 * Converte o grafo do editor no DTO aceito pelo backend.
 *
 * `nodeKey` recebe o próprio `id`: o editor não mantém uma chave estável
 * separada, e o backend só exige unicidade dentro da versão (UUID garante).
 * Handles e metadados ausentes viram `null` — o formato do backend não tem
 * `undefined`.
 *
 * Campos de validação (validationErrors, validationWarnings) são
 * transitentos e NÃO são incluídos no `config` persistido.
 */
function serializeNodeData(data: FlowNodeData): Record<string, unknown> {
  const coreData = { ...(data as Record<string, unknown>) };
  delete coreData.validationErrors;
  delete coreData.validationWarnings;
  return coreData;
}

export function serializeGraph(
  versionId: string,
  nodes: FlowNode[],
  edges: FlowEdge[],
): WorkflowVersionGraphDataDTO {
  return {
    workflowVersionId: versionId,
    nodes: nodes.map((node) => ({
      id: node.id,
      nodeKey: node.id,
      nodeType: node.type,
      positionX: node.position.x,
      positionY: node.position.y,
      config: serializeNodeData(node.data),
    })),
    connections: edges.map((edge) => ({
      id: edge.id,
      workflowVersionId: versionId,
      sourceNodeId: edge.source,
      targetNodeId: edge.target,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
      metadata: null,
    })),
  };
}

/**
 * Snapshot canônico do grafo para detectar alterações reais de conteúdo.
 *
 * Só o que é PERSISTIDO entra no snapshot (id, tipo, posição e config dos
 * nós; endpoints e handles das arestas). Flags de UI do React Flow — como
 * `selected` ou as medições `width`/`height` que a lib grava no próprio nó —
 * ficam de fora: selecionar um nó ou abrir o painel NÃO é uma alteração de
 * grafo e não pode acender o "não salvo".
 */
export function graphSnapshot(nodes: FlowNode[], edges: FlowEdge[]): string {
  return JSON.stringify({
    nodes: nodes.map((node) => [
      node.id,
      node.type,
      node.position.x,
      node.position.y,
      // Usa serializeNodeData para ignorar campos temporários (validationErrors/Warnings)
      serializeNodeData(node.data),
    ]),
    edges: edges.map((edge) => [
      edge.id,
      edge.source,
      edge.target,
      edge.sourceHandle ?? null,
      edge.targetHandle ?? null,
    ]),
  });
}

/**
 * Calcula os contadores de erros e avisos por nó a partir do resultado de validação.
 * 
 * Agrupa as issues por nodeId e ignora as que não têm nodeId (problemas gerais).
 * Retorna um Map onde cada chave é um nodeId e o valor tem os contadores.
 * 
 * @param result O resultado da validação do workflow (pode ser null)
 * @returns Map<nodeId, { errors: number; warnings: number }>
 */
export function computeNodeValidationCounts(
  result: ValidationResult | null,
): Map<string, { errors: number; warnings: number }> {
  const counts = new Map<string, { errors: number; warnings: number }>();

  if (!result) return counts;

  const allIssues = [...result.errors, ...result.warnings];

  for (const issue of allIssues) {
    if (!issue.nodeId) continue;

    const current = counts.get(issue.nodeId);
    if (current) {
      if (issue.severity === "ERROR") {
        current.errors += 1;
      } else {
        current.warnings += 1;
      }
    } else {
      counts.set(issue.nodeId, {
        errors: issue.severity === "ERROR" ? 1 : 0,
        warnings: issue.severity === "WARNING" ? 1 : 0,
      });
    }
  }

  return counts;
}
