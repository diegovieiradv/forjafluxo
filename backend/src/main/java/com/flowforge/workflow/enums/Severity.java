package com.flowforge.workflow.enums;

/**
 * Severidade de um problema de validação.
 * - {@code ERROR}: intervenção obrigatória antes de salvar ou executar.
 * - {@code WARNING}: observação que não impede a gravação.
 */
public enum Severity {
    ERROR,
    WARNING
}