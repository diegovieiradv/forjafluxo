package com.flowforge.workflow;

import java.util.UUID;

import com.flowforge.auth.exception.ResourceNotFoundException;
import com.flowforge.auth.security.CurrentUser;
import com.flowforge.domain.enums.WorkflowVersionStatus;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
import com.flowforge.domain.repository.WorkflowRepository;
import com.flowforge.domain.repository.WorkflowVersionRepository;
import com.flowforge.workflow.dto.WorkflowVersionResponse;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Versionamento de workflow: criação de versão em DRAFT e publicação
 * {@code DRAFT → ACTIVE}.
 *
 * <p><b>Ciclo de status.</b> A única transição exposta é
 * {@code DRAFT → ACTIVE} via {@link #publish}. {@code ACTIVE} é o estado
 * "publicado" — o enum {@link WorkflowVersionStatus} permanece
 * {@code {DRAFT, ACTIVE, ARCHIVED}} (nenhum valor novo; a coluna da V1 já prevê
 * "ativação/publicação" como regra de negócio). {@code Workflow.status} não é
 * afetado: publicar uma versão não muda o workflow.
 *
 * <p><b>Múltiplos DRAFTs são permitidos</b> (regra explícita desta etapa): não
 * existe constraint de "único DRAFT/ACTIVE" e a publicação é uma transição
 * <i>individual</i> da versão. Restrições de vigência, arquivamento automático
 * ou "uma versão ativa por workflow" ficam para prompts posteriores.
 *
 * <p><b>Histórico imutável por contrato.</b> Não há endpoint de edição de
 * versão e não há DELETE de versão: dados de uma versão não são alterados nem
 * removidos pela API (a única remoção é a exclusão do workflow, em cascata).
 * Nenhuma transição além de {@code DRAFT → ACTIVE} existe — ACTIVE não volta
 * para DRAFT.
 *
 * <p><b>Ownership (cadeia completa).</b> Toda leitura/mutação percorre
 * {@code workflow (filtro user_id) → workflow_version (filtro workflow_id)}.
 * Nunca se usa {@code findById} isolado: id de workflow ou de versão conhecido
 * não é autorização (IDOR) e qualquer elo vazio →
 * {@link ResourceNotFoundException} (404 genérico, anti-enumeração). O lock
 * pessimista é usado apenas na criação; leituras usam a query normal.
 *
 * <p>O corpo dos endpoints nunca é lido (não há {@code @RequestBody}), portanto
 * não há mass assignment: número de versão e status são sempre derivados do
 * servidor.
 */
@Service
public class WorkflowVersionService {

    private final WorkflowRepository workflowRepository;
    private final WorkflowVersionRepository workflowVersionRepository;
    private final CurrentUser currentUser;

    public WorkflowVersionService(WorkflowRepository workflowRepository,
            WorkflowVersionRepository workflowVersionRepository,
            CurrentUser currentUser) {
        this.workflowRepository = workflowRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.currentUser = currentUser;
    }

    /**
     * Cria a próxima versão do workflow em DRAFT com
     * {@code versionNumber = MAX + 1} (1 se ainda não houver versões).
     *
     * <p><b>Concorrência:</b> a leitura do {@code MAX} e a inserção acontecem
     * sob lock pessimista na linha do workflow
     * ({@code findWithLockByIdAndUser_Id}), serializando criações do mesmo
     * workflow. A lock query carrega o mesmo filtro de ownership da consulta
     * normal, então o 404 é idêntico. A {@code UNIQUE (workflow_id,
     * version_number)} é a defesa final: violação →
     * {@link WorkflowVersionConflictException} (409), <b>sem</b> repetir o
     * INSERT na mesma transação (no Postgres ela já está abortada).
     */
    @Transactional
    public WorkflowVersionResponse create(UUID workflowId) {
        Workflow workflow = workflowRepository
                .findWithLockByIdAndUser_Id(workflowId, currentUser.getUserId())
                .orElseThrow(ResourceNotFoundException::new);

        Number max = workflowVersionRepository.findMaxVersionNumber(workflowId);

        WorkflowVersion version = new WorkflowVersion();
        version.setWorkflow(workflow);
        version.setVersionNumber(max == null ? 1 : max.intValue() + 1);
        version.setStatus(WorkflowVersionStatus.DRAFT);
        try {
            // flush aqui dentro: a violação de UNIQUE fica visível dentro do método
            return WorkflowVersionResponse.from(workflowVersionRepository.saveAndFlush(version));
        } catch (DataIntegrityViolationException ex) {
            throw new WorkflowVersionConflictException();
        }
    }

    /**
     * Versões do workflow, ordenadas por {@code versionNumber DESC} (sort do
     * cliente ignorado pelo controller). Paginação clamped.
     *
     * <p>Múltiplos DRAFTs convivem na mesma listagem — não há restrição de
     * versão única.
     */
    @Transactional(readOnly = true)
    public Page<WorkflowVersionResponse> list(UUID workflowId, Pageable pageable) {
        findOwnedWorkflow(workflowId);
        return workflowVersionRepository
                .findByWorkflow_Id(workflowId, pageable)
                .map(WorkflowVersionResponse::from);
    }

    @Transactional(readOnly = true)
    public WorkflowVersionResponse get(UUID workflowId, UUID versionId) {
        return WorkflowVersionResponse.from(findOwnedVersion(workflowId, versionId));
    }

    /**
     * Única transição da API: {@code DRAFT → ACTIVE}. Publicar uma versão já
     * ACTIVE → {@link WorkflowVersionAlreadyPublishedException} (409). Não há
     * caminho de volta para DRAFT.
     */
    @Transactional
    public WorkflowVersionResponse publish(UUID workflowId, UUID versionId) {
        WorkflowVersion version = findOwnedVersion(workflowId, versionId);
        if (version.getStatus() != WorkflowVersionStatus.DRAFT) {
            throw new WorkflowVersionAlreadyPublishedException();
        }
        version.setStatus(WorkflowVersionStatus.ACTIVE);
        // flush aqui dentro: @PreUpdate roda antes do mapeamento → updatedAt coerente na resposta
        workflowVersionRepository.flush();
        return WorkflowVersionResponse.from(version);
    }

    /**
     * Cadeia de ownership da versão: workflow autorizado primeiro (404 se
     * vazio), depois a versão <b>dentro</b> desse workflow. Uma versão válida
     * usada com o workflowId errado (mesmo dono ou não) → 404.
     */
    private WorkflowVersion findOwnedVersion(UUID workflowId, UUID versionId) {
        findOwnedWorkflow(workflowId);
        return workflowVersionRepository
                .findByWorkflow_IdAndId(workflowId, versionId)
                .orElseThrow(ResourceNotFoundException::new);
    }

    /** Ownership lookup: id inexistente OU de outro usuário → mesmo 404 genérico. */
    private Workflow findOwnedWorkflow(UUID workflowId) {
        return workflowRepository
                .findByIdAndUser_Id(workflowId, currentUser.getUserId())
                .orElseThrow(ResourceNotFoundException::new);
    }
}
