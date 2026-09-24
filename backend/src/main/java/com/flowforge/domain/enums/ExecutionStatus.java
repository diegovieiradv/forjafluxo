package com.flowforge.domain.enums;

/**
 * Status de uma execução (coluna executions.status).
 * Espelha o CHECK do banco: IN ('PENDING','RUNNING','SUCCESS','FAILED').
 */
public enum ExecutionStatus {
    PENDING,
    RUNNING,
    SUCCESS,
    FAILED
}
