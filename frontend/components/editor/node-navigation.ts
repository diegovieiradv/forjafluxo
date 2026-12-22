import type { FlowNode } from "./flow-node-types";

/**
 * Seleciona apenas o nó alvo, desmarcando todos os demais.
 *
 * Retorna uma nova lista de nós com `selected=true` apenas no nó alvo,
 * ou `null` se o nodeId não existir na lista. Não muta o array original.
 *
 * @param nodes Lista atual de nós do React Flow
 * @param nodeId ID do nó a ser selecionado
 * @returns Novo array de nós ou null se não encontrado
 */
export function selectOnlyNode(nodes: FlowNode[], nodeId: string): FlowNode[] | null {
  const targetIndex = nodes.findIndex((n) => n.id === nodeId);
  if (targetIndex === -1) return null;

  // Verifica se o nó já estava selecionado (otimização para evitar re-render)
  let needsUpdate = false;
  for (let i = 0; i < nodes.length; i++) {
    const currentlySelected = nodes[i].selected;
    const shouldBeSelected = i === targetIndex;
    if (currentlySelected !== shouldBeSelected) {
      needsUpdate = true;
      break;
    }
  }
  if (!needsUpdate) return nodes;

  // Cria novo array com as seleções atualizadas
  return nodes.map((node, index) => ({
    ...node,
    selected: index === targetIndex,
  }));
}