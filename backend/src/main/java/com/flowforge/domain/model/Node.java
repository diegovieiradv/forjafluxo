package com.flowforge.domain.model;

import java.util.Map;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "nodes", uniqueConstraints = {
        @UniqueConstraint(name = "uq_nodes_workflow_version_node_key",
                columnNames = {"workflow_version_id", "node_key"}),
        @UniqueConstraint(name = "uq_nodes_workflow_version_id",
                columnNames = {"workflow_version_id", "id"})
})
public class Node extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "workflow_version_id", nullable = false)
    private WorkflowVersion workflowVersion;

    @Column(name = "node_key", length = 100, nullable = false)
    private String nodeKey;

    @Column(name = "node_type", length = 100, nullable = false)
    private String nodeType;

    @Column(name = "position_x", nullable = false)
    private double positionX;

    @Column(name = "position_y", nullable = false)
    private double positionY;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "config", nullable = true)
    private Map<String, Object> config;

    /**
     * Fixa o id antes do persist. Necessário porque o service de grafo vive em
     * outro pacote ({@code com.flowforge.workflow}) e o {@code setId} protegido
     * do {@link BaseEntity} não é acessível lá.
     */
    public void assignId(UUID id) {
        this.id = id;
    }

    public WorkflowVersion getWorkflowVersion() {
        return workflowVersion;
    }

    public void setWorkflowVersion(WorkflowVersion workflowVersion) {
        this.workflowVersion = workflowVersion;
    }

    public String getNodeKey() {
        return nodeKey;
    }

    public void setNodeKey(String nodeKey) {
        this.nodeKey = nodeKey;
    }

    public String getNodeType() {
        return nodeType;
    }

    public void setNodeType(String nodeType) {
        this.nodeType = nodeType;
    }

    public double getPositionX() {
        return positionX;
    }

    public void setPositionX(double positionX) {
        this.positionX = positionX;
    }

    public double getPositionY() {
        return positionY;
    }

    public void setPositionY(double positionY) {
        this.positionY = positionY;
    }

    public Map<String, Object> getConfig() {
        return config;
    }

    public void setConfig(Map<String, Object> config) {
        this.config = config;
    }
}
