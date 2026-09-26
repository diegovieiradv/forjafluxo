package com.flowforge.workflow.dto;

import java.time.Instant;
import java.util.UUID;

import com.flowforge.domain.enums.WorkflowStatus;
import com.flowforge.domain.model.Workflow;

/**
 * Visão do workflow para o cliente: apenas identificador, campos editáveis,
 * status e timestamps.
 *
 * <p>Não expõe {@code userId}/owner — o dono é implícito no token e agregar o
 * usuário aqui só criaria superfície de vazamento. O hash/relações da entidade
 * também nunca saem deste DTO.
 */
public record WorkflowResponse(
        UUID id,
        String name,
        String description,
        WorkflowStatus status,
        Instant createdAt,
        Instant updatedAt) {

    public static WorkflowResponse from(Workflow workflow) {
        return new WorkflowResponse(
                workflow.getId(),
                workflow.getName(),
                workflow.getDescription(),
                workflow.getStatus(),
                workflow.getCreatedAt(),
                workflow.getUpdatedAt());
    }
}
