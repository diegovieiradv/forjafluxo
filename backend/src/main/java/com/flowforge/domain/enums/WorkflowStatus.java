package com.flowforge.domain.enums;

/**
 * Status de um workflow (coluna workflows.status).
 * VARCHAR(30) sem CHECK no banco — valores alinhados ao default 'DRAFT'.
 */
public enum WorkflowStatus {
    DRAFT,
    ACTIVE,
    ARCHIVED
}
