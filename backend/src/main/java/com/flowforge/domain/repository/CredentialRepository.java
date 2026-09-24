package com.flowforge.domain.repository;

import java.util.UUID;

import com.flowforge.domain.model.Credential;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CredentialRepository extends JpaRepository<Credential, UUID> {
}
