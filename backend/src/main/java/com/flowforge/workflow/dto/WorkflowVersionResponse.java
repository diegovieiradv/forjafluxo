package com.flowforge.workflow.dto;

import java.time.Instant;
import java.util.UUID;

import com.flowforge.domain.enums.WorkflowVersionStatus;
import com.flowforge.domain.model.WorkflowVersion;

/**
 * Visão de uma versão para o cliente: identificador, número sequencial, status
 * e timestamps.
 *
 * <p>Não expõe a relação {@code workflow} nem usuário/dono — o dono é implícito
 * no token e agregar essas referências aqui só criaria superfície de vazamento
 * (e tocaria uma relação lazy com {@code open-in-view=false}).
 *
 * <p>Não existe request DTO correspondente: os endpoints de criação/publicação
 * <b>não</b> declaram {@code @RequestBody}, então o corpo do cliente é ignorado
 * por construção (sem binding não há mass assignment).
 */
public record WorkflowVersionResponse(
        UUID id,
        int versionNumber,
        WorkflowVersionStatus status,
        Instant createdAt,
        Instant updatedAt) {

    public static WorkflowVersionResponse from(WorkflowVersion version) {
        return new WorkflowVersionResponse(
                version.getId(),
                version.getVersionNumber(),
                version.getStatus(),
                version.getCreatedAt(),
                version.getUpdatedAt());
    }
}
