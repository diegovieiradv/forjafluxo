package com.flowforge.workflow.dto;

import java.util.Map;
import java.util.UUID;

/**
 * DTO para troca de dados de nós entre o frontend e backend.
 * Contém apenas os campos necessários para a representação do grafo:
 * - identificador único do nó
 * - chave do nó (única dentro da versão do workflow)
 * - tipo do nó
 * - posição X e Y
 * - configuração do nó (JSONB)
 */
public record NodeDTO(
        UUID id,
        String nodeKey,
        String nodeType,
        double positionX,
        double positionY,
        Map<String, Object> config) {
}