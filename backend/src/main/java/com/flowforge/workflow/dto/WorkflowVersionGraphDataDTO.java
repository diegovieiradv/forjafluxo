package com.flowforge.workflow.dto;

import java.util.List;
import java.util.UUID;

/**
 * DTO para representar os dados completos do grafo de uma versão de workflow.
 * Contém todos os nós e conexões pertencentes à versão do workflow.
 */
public record WorkflowVersionGraphDataDTO(
        UUID workflowVersionId,
        List<NodeDTO> nodes,
        List<ConnectionDTO> connections) {
}