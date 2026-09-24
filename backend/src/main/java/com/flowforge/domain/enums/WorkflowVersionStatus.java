package com.flowforge.domain.enums;

/**
 * Status de uma versão de workflow (coluna workflow_versions.status).
 * VARCHAR(30) sem CHECK no banco — valores alinhados ao default 'DRAFT'.
 */
public enum WorkflowVersionStatus {
    DRAFT,
    ACTIVE,
    ARCHIVED
}
