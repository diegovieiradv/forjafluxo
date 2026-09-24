package com.flowforge.domain.repository;

import java.util.Optional;
import java.util.UUID;

import com.flowforge.domain.model.Credential;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Ownership-aware: para recursos privados por ID, toda consulta de autorização
 * DEVE filtrar pelo usuário autenticado — um UUID de id conhecido <b>não</b> é
 * autorização (IDOR). Usar {@link #findByIdAndUser_Id} / {@link #existsByIdAndUser_Id}
 * nos endpoints; inexistente ou de outro usuário → vazio/false e o endpoint
 * responde 404 genérico ({@code ResourceNotFoundException}, anti-enumeração).
 *
 * <p>Sem {@code @PreAuthorize} nesta etapa — o ownership vive na query (mais
 * testável). Descendentes de workflow herdam autorização via join ao workflow
 * raiz no futuro (ver {@link WorkflowRepository}) — não duplicar coluna de usuário.
 */
public interface CredentialRepository extends JpaRepository<Credential, UUID> {

    /** Lookup autorizado: credencial do id SOMENTE se pertencer a {@code userId}. */
    Optional<Credential> findByIdAndUser_Id(UUID id, UUID userId);

    /** Existência autorizada (p/ 404 anti-enumeração sem carregar a entidade). */
    boolean existsByIdAndUser_Id(UUID id, UUID userId);
}
