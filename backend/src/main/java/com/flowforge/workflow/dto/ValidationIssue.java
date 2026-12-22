package com.flowforge.workflow.dto;

import java.util.UUID;

import com.flowforge.workflow.enums.Severity;

/**
 * Problema identificado durante a validação do grafo.
 *
 * @param code Código interno do problema (ex.: "EMPTY_GRAPH", "CYCLE_DETECTED").
 * @param message Mensagem descritiva para o usuário.
 * @param nodeId ID do nó envolvido (se aplicável).
 * @param edgeId ID da conexão envolvida (se aplicável).
 * @param severity Severidade: ERROR ou WARNING.
 */
public record ValidationIssue(
        String code,
        String message,
        UUID nodeId,
        UUID edgeId,
        Severity severity) {
}