package com.flowforge.domain.repository;

import java.util.UUID;

import com.flowforge.domain.model.WorkflowVersion;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkflowVersionRepository extends JpaRepository<WorkflowVersion, UUID> {
}
