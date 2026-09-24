package com.flowforge.domain.repository;

import java.util.UUID;

import com.flowforge.domain.model.Workflow;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkflowRepository extends JpaRepository<Workflow, UUID> {
}
