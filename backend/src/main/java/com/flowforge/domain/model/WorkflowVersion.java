package com.flowforge.domain.model;

import java.util.ArrayList;
import java.util.List;

import com.flowforge.domain.enums.WorkflowVersionStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "workflow_versions", uniqueConstraints = {
        @UniqueConstraint(name = "uq_workflow_versions_workflow_version",
                columnNames = {"workflow_id", "version_number"})
})
public class WorkflowVersion extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "workflow_id", nullable = false)
    private Workflow workflow;

    @Column(name = "version_number", nullable = false)
    private int versionNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 30, nullable = false)
    private WorkflowVersionStatus status = WorkflowVersionStatus.DRAFT;

    @OneToMany(mappedBy = "workflowVersion", fetch = FetchType.LAZY)
    private List<Node> nodes = new ArrayList<>();

    @OneToMany(mappedBy = "workflowVersion", fetch = FetchType.LAZY)
    private List<Execution> executions = new ArrayList<>();

    public Workflow getWorkflow() {
        return workflow;
    }

    public void setWorkflow(Workflow workflow) {
        this.workflow = workflow;
    }

    public int getVersionNumber() {
        return versionNumber;
    }

    public void setVersionNumber(int versionNumber) {
        this.versionNumber = versionNumber;
    }

    public WorkflowVersionStatus getStatus() {
        return status;
    }

    public void setStatus(WorkflowVersionStatus status) {
        this.status = status;
    }

    public List<Node> getNodes() {
        return nodes;
    }

    public void setNodes(List<Node> nodes) {
        this.nodes = nodes;
    }

    public List<Execution> getExecutions() {
        return executions;
    }

    public void setExecutions(List<Execution> executions) {
        this.executions = executions;
    }
}
