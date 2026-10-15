package com.flowforge.domain.model;

import java.util.Map;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * Aresta do grafo. FKs compostas (workflow_version_id, source/target_node_id)
 * não são mapeadas como associações JPA — apenas colunas UUID puras.
 * O CHECK source_node_id &lt;&gt; target_node_id é validado somente pelo banco.
 */
@Entity
@Table(name = "connections")
public class Connection extends BaseEntity {

    @Column(name = "workflow_version_id", nullable = false)
    private UUID workflowVersionId;

    @Column(name = "source_node_id", nullable = false)
    private UUID sourceNodeId;

    @Column(name = "target_node_id", nullable = false)
    private UUID targetNodeId;

    @Column(name = "source_handle", length = 100, nullable = true)
    private String sourceHandle;

    @Column(name = "target_handle", length = 100, nullable = true)
    private String targetHandle;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metadata", nullable = true)
    private Map<String, Object> metadata;

    /**
     * Fixa o id antes do persist. Necessário porque o service de grafo vive em
     * outro pacote ({@code com.flowforge.workflow}) e o {@code setId} protegido
     * do {@link BaseEntity} não é acessível lá.
     */
    public void assignId(UUID id) {
        this.id = id;
    }

    public UUID getWorkflowVersionId() {
        return workflowVersionId;
    }

    public void setWorkflowVersionId(UUID workflowVersionId) {
        this.workflowVersionId = workflowVersionId;
    }

    public UUID getSourceNodeId() {
        return sourceNodeId;
    }

    public void setSourceNodeId(UUID sourceNodeId) {
        this.sourceNodeId = sourceNodeId;
    }

    public UUID getTargetNodeId() {
        return targetNodeId;
    }

    public void setTargetNodeId(UUID targetNodeId) {
        this.targetNodeId = targetNodeId;
    }

    public String getSourceHandle() {
        return sourceHandle;
    }

    public void setSourceHandle(String sourceHandle) {
        this.sourceHandle = sourceHandle;
    }

    public String getTargetHandle() {
        return targetHandle;
    }

    public void setTargetHandle(String targetHandle) {
        this.targetHandle = targetHandle;
    }

    public Map<String, Object> getMetadata() {
        return metadata;
    }

    public void setMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
    }
}
