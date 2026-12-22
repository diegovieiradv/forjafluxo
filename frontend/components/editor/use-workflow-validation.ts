"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FlowEdge, FlowNode } from "./flow-node-types";
import { graphSnapshot, serializeGraph } from "./graph-persistence";
import { validateWorkflow, type ValidationResult } from "@/lib/api/endpoints";
import { toFriendlyError } from "@/lib/api/errors";

export interface ValidationState {
  status: "idle" | "validating" | "success" | "results" | "error";
  result: ValidationResult | null;
  networkError: string | null;
}

export interface UseWorkflowValidationProps {
  workflowId: string;
  versionId: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface UseWorkflowValidationReturn {
  validationState: ValidationState;
  handleValidate: () => Promise<void>;
}

/**
 * Hook para gerenciar a validação de workflow.
 *
 * - Usa requestIdRef para descartar respostas obsoletas (concorrência), também
 *   incrementado pelo efeito de invalidação para matar requisições em voo
 * - Usa validationSnapshotRef para invalidar quando o grafo mudar desde a requisição
 * - Usa currentSnapshotRef (snapshot do render vigente) para o descarte da
 *   resposta ser efetivo mesmo antes do efeito de invalidação rodar
 * - Não interfere no salvarem (savedSnapshot) - validação é independente
 */
export function useWorkflowValidation({
  workflowId,
  versionId,
  nodes,
  edges,
}: UseWorkflowValidationProps): UseWorkflowValidationReturn {
  const [validationState, setValidationState] = useState<ValidationState>({
    status: "idle",
    result: null,
    networkError: null,
  });

  // Request ID para descartar respostas obsoletas
  const requestIdRef = useRef(0);

  // Snapshot no momento da validação, para comparar depois
  const validationSnapshotRef = useRef<string | null>(null);

  // Snapshot atual do grafo
  const currentSnapshot = graphSnapshot(nodes, edges);

  /*
   * Snapshot do render VIGENTE, mantido em ref e atualizado em useLayoutEffect
   * (sincronamente após o commit, antes da pintura): uma resposta que chega
   * depois de uma mudança do grafo consegue comparar com o grafo real de
   * agora — comparar com os arrays da closure seria sempre igual ao snapshot
   * do request (código morto). O próprio efeito de invalidação também mata a
   * requisição em voo via requestId, cobrindo a janela entre commit e efeito.
   */
  const currentSnapshotRef = useRef(currentSnapshot);
  useLayoutEffect(() => {
    currentSnapshotRef.current = currentSnapshot;
  }, [currentSnapshot]);

  /*
   * Invalidação: quando o snapshot muda e não está no estado idle,
   * reseta o estado de validação. Compatível apenas com mudanças
   * reais no grafo (ignora seleção/zoom via graphSnapshot).
   *
   * IMPORTANTE: NÃO zeramos validationSnapshotRef.current após sucesso/erro.
   * Isso permite que o efeito detecte mudanças no grafo e invalida o estado.
   */
  useEffect(() => {
    // Só invalida se:
    // 1. Estado não está idle (pode estar "validating" ou "results"/"success")
    // 2. validationSnapshotRef está definido (houve uma validação iniciada)
    // 3. O snapshot atual difere do snapshot da validação
    if (
      validationState.status !== "idle" &&
      validationSnapshotRef.current !== null &&
      currentSnapshot !== validationSnapshotRef.current
    ) {
      // Incrementa o requestId ANTES de resetar: qualquer resposta em voo
      // (requisição ainda pendente) fica obsoleta e será descartada.
      requestIdRef.current += 1;
      setValidationState({
        status: "idle",
        result: null,
        networkError: null,
      });
      // Zera o ref APÓS invalidar para evitar múltiplas invalidações
      validationSnapshotRef.current = null;
    }
  }, [
    currentSnapshot,
    validationState.status,
    setValidationState,
  ]);

  /*
   * Handler principal de validação.
   * - Captura snapshot no momento da requisição
   * - Usa requestId para concorrência
   * - NÃO zeria validationSnapshotRef - o efeito de invalidação cuida disso
   */
  const handleValidate = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;
    const snapshotAtRequest = graphSnapshot(nodes, edges);

    // Armazena o snapshot no momento da validação
    validationSnapshotRef.current = snapshotAtRequest;

    setValidationState({
      status: "validating",
      result: null,
      networkError: null,
    });

    try {
      const result = await validateWorkflow(
        workflowId,
        versionId,
        serializeGraph(versionId, nodes, edges),
      );

      // Descarta se requestId mudou (nova requisição foi disparada ou o
      // efeito de invalidação incrementou por mudança de grafo)
      if (requestIdRef.current !== currentRequestId) return;

      // Descarta se o grafo mudou desde a requisição: compara o snapshot do
      // request com o snapshot VIGENTE no momento da resposta (ref do render).
      if (currentSnapshotRef.current !== snapshotAtRequest) return;

      setValidationState({
        status: result.errors.length > 0 || result.warnings.length > 0 ? "results" : "success",
        result,
        networkError: null,
      });
    } catch (e: unknown) {
      // Só mostra erro se requestId ainda estiver atual
      if (requestIdRef.current !== currentRequestId) return;

      setValidationState({
        status: "error",
        result: null,
        networkError: e instanceof Error ? e.message : toFriendlyError(e),
      });
    }
  }, [nodes, edges, workflowId, versionId, setValidationState]);

  return {
    validationState,
    handleValidate,
  };
}

// Re-export do tipo para uso externo
export type { ValidationResult } from "@/lib/api/endpoints";