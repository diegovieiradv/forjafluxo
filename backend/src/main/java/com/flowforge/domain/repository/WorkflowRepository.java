package com.flowforge.domain.repository;

import java.util.Optional;
import java.util.UUID;

import com.flowforge.domain.model.Workflow;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    /**
     * Mesmo lookup autorizado de {@link #findByIdAndUser_Id}, mas com lock
     * pessimista ({@code SELECT ... FOR UPDATE}) — usado <b>só</b> na criação de
     * versão, para serializar criações concorrentes do mesmo workflow dentro da
     * transação (o {@code MAX(version_number)} lido em seguida é estável e o
     * {@code UNIQUE (workflow_id, version_number)} só falharia como fallback).
     *
     * <p>O filtro de usuário é idêntico ao da consulta normal → mesmo 404
     * anti-enumeração; a linha de outro usuário/inexistente não é sequestrada
     * (o {@code FOR UPDATE} só alcança a linha retornada). Leituras usam
     * {@link #findByIdAndUser_Id} — lock só onde há mutação.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select w from Workflow w where w.id = :id and w.user.id = :userId")
    Optional<Workflow> findWithLockByIdAndUser_Id(@Param("id") UUID id,
            @Param("userId") UUID userId);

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
