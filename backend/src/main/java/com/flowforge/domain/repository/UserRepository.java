package com.flowforge.domain.repository;

import java.util.Optional;
import java.util.UUID;

import com.flowforge.domain.model.User;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {

    /** Busca case-insensitive; o email é normalizado para lowercase antes de salvar/consultar. */
    Optional<User> findByEmailIgnoreCase(String email);
}
