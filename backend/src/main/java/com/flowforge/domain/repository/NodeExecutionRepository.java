package com.flowforge.domain.repository;

import java.util.UUID;

import com.flowforge.domain.model.NodeExecution;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NodeExecutionRepository extends JpaRepository<NodeExecution, UUID> {
}
