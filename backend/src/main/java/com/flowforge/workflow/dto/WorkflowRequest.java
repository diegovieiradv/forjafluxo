package com.flowforge.workflow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Payload de criação/atualização de workflow — mesmo contrato para POST e PUT
 * (PUT substitui os campos editáveis, não faz merge parcial).
 *
 * <p>Mass assignment impossível por construção: o record NÃO expõe {@code id},
 * {@code status} nem {@code userId}. O status nasce como DRAFT no servidor e o
 * dono vem sempre do token autenticado, nunca do request.
 *
 * <p>{@code description} é opcional (coluna TEXT no banco), por isso sem
 * {@code @Size}: só {@code name} tem limite de tamanho (VARCHAR(200)).
 */
public record WorkflowRequest(
        @NotBlank(message = "must not be blank")
        @Size(min = 1, max = 200, message = "must be between 1 and 200 characters")
        String name,

        String description) {
}
