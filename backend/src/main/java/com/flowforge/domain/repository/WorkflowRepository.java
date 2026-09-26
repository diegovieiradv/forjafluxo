package com.flowforge.domain.repository;

import java.util.Optional;
import java.util.UUID;

import com.flowforge.domain.model.Workflow;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Ownership-aware: para recursos privados por ID, toda consulta de autorização
 * DEVE filtrar pelo usuário autenticado — um UUID de id conhecido <b>não</b> é
 * autorização (IDOR). Usar {@link #findByIdAndUser_Id} / {@link #existsByIdAndUser_Id}
 * nos endpoints; inexistente ou de outro usuário → vazio/false e o endpoint
 * responde 404 genérico ({@code ResourceNotFoundException}, anti-enumeração).
 *
 * <p>Sem {@code @PreAuthorize} nesta etapa — o ownership vive na query (mais
 * testável). Descendentes (WorkflowVersion, Node, Connection, Execution, ...)
 * <b>não</b> carregam {@code user_id}: no futuro herdam autorização via join ao
 * workflow raiz ({@code findByIdAndUser_Id}) — não duplicar coluna de usuário.
 */
public interface WorkflowRepository extends JpaRepository<Workflow, UUID> {

    /** Lookup autorizado: workflow do id SOMENTE se pertencer a {@code userId}. */
    Optional<Workflow> findByIdAndUser_Id(UUID id, UUID userId);

    /** Existência autorizada (p/ 404 anti-enumeração sem carregar a entidade). */
    boolean existsByIdAndUser_Id(UUID id, UUID userId);

    /**
     * Listagem paginada de UM usuário — nunca {@code findAll()} na API de
     * usuário. O {@code user} vem no graph para não depender de lazy-loading
     * fora da transação ({@code open-in-view=false}).
     */
    @EntityGraph(attributePaths = {"user"})
    Page<Workflow> findAllByUser_Id(UUID userId, Pageable pageable);
}
