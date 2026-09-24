package com.flowforge.domain.repository;

import java.util.UUID;

import com.flowforge.domain.model.Execution;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExecutionRepository extends JpaRepository<Execution, UUID> {
}
