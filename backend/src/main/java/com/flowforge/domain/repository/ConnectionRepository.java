package com.flowforge.domain.repository;

import java.util.List;
import java.util.UUID;

import com.flowforge.domain.model.Connection;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ConnectionRepository extends JpaRepository<Connection, UUID> {

    /** {@code workflow_version_id} é coluna UUID direta (sem associação JPA). */
    List<Connection> findByWorkflowVersionId(UUID workflowVersionId);

    void deleteByWorkflowVersionId(UUID workflowVersionId);
}
