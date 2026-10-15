package com.flowforge.domain.repository;

import java.util.List;
import java.util.UUID;

import com.flowforge.domain.model.Node;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NodeRepository extends JpaRepository<Node, UUID> {

    /** Path {@code workflowVersion.id} — {@code workflowVersion} é associação ManyToOne. */
    List<Node> findByWorkflowVersion_Id(UUID workflowVersionId);

    void deleteByWorkflowVersion_Id(UUID workflowVersionId);
}
