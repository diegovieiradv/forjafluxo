package com.flowforge.domain.enums;

/**
 * Status de uma execução de node (coluna node_executions.status).
 * Espelha o CHECK do banco: IN ('PENDING','RUNNING','SUCCESS','FAILED').
 */
public enum NodeExecutionStatus {
    PENDING,
    RUNNING,
    SUCCESS,
    FAILED
}
