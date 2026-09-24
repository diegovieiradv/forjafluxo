package com.flowforge.domain.repository;

import java.util.UUID;

import com.flowforge.domain.model.Node;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NodeRepository extends JpaRepository<Node, UUID> {
}
