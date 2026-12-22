package com.flowforge.workflow.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Resultado da validação de um grafo de workflow.
 *
 * @param valid True se o grafo é válido (sem erros), false caso contrário.
 * @param errors Lista de problemas que bloqueiam a gravação/execução.
 * @param warnings Lista de observações que não impedem a gravação/execução.
 * @param versionId ID da versão do workflow validada.
 * @param validatedAt Timestamp da validação.
 */
public record ValidationResult(
        boolean valid,
        List<ValidationIssue> errors,
        List<ValidationIssue> warnings,
        UUID versionId,
        Instant validatedAt) {
}