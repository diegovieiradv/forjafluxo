package com.flowforge.workflow.dto;

import java.util.Map;
import java.util.UUID;

/**
 * DTO para troca de dados de conexões entre o frontend e backend.
 * Contém apenas os campos necessários para a representação do grafo:
 * - identificador único da conexão
 * - ID da versão do workflow a laquelle a conexão pertence
 * - ID do nó fonte
 * - ID do nó destino
 * - handle da porta de fonte (opcional)
 * - handle da porta de destino (opcional)
 * - metadados adicionais (JSONB)
 */
public record ConnectionDTO(
        UUID id,
        UUID workflowVersionId,
        UUID sourceNodeId,
        UUID targetNodeId,
        String sourceHandle,
        String targetHandle,
        Map<String, Object> metadata) {
}