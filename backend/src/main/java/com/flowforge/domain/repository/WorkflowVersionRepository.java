package com.flowforge.domain.repository;

import java.util.Optional;
import java.util.UUID;

import com.flowforge.domain.model.WorkflowVersion;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Consultas de versão SEMPRE penduradas no workflow raiz — WorkflowVersion não
 * tem coluna de usuário, então a autorização herda do ownership do workflow
 * (não duplicar coluna de usuário).
 *
 * <p>Use {@link #findByWorkflow_IdAndId} (nunca {@code findById} isolado) para
 * recursos por id: o primeiro parâmetro ancora a versão no workflow autorizado
 * e o segundo falha sozinho → 404 anti-enumeração.
 *
 * <p>Sem {@code @EntityGraph} nas consultas desta etapa: a resposta de versão
 * não toca a relação lazy {@code workflow} (lição do Prompt 7 — fetch
 * desnecessário só adiciona joins).
 */
public interface WorkflowVersionRepository extends JpaRepository<WorkflowVersion, UUID> {

    /**
     * Cadeia de ownership: versão {@code versionId} SOMENTE se pertencer ao
     * workflow {@code workflowId} (cujo ownership já foi validado pelo caller).
     */
    Optional<WorkflowVersion> findByWorkflow_IdAndId(UUID workflowId, UUID versionId);

    /** Listagem paginada das versões de UM workflow — nunca findAll() na API. */
    Page<WorkflowVersion> findByWorkflow_Id(UUID workflowId, Pageable pageable);

    /**
     * {@code MAX(version_number)} do workflow, para a numeração sequencial
     * ({@code MAX + 1}). {@code null} quando o workflow ainda não tem versões.
     *
     * <p>Retorna {@code Number} porque a tipagem exata do agregado (Integer ou
     * Long) é definida pelo Hibernate; o service usa {@code intValue()}.
     */
    @Query("select max(v.versionNumber) from WorkflowVersion v where v.workflow.id = :workflowId")
    Number findMaxVersionNumber(@Param("workflowId") UUID workflowId);
}
