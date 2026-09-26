package com.flowforge.workflow;

import java.util.UUID;

import com.flowforge.auth.exception.InvalidTokenException;
import com.flowforge.auth.exception.ResourceNotFoundException;
import com.flowforge.auth.security.CurrentUser;
import com.flowforge.domain.enums.WorkflowStatus;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.repository.UserRepository;
import com.flowforge.domain.repository.WorkflowRepository;
import com.flowforge.workflow.dto.WorkflowRequest;
import com.flowforge.workflow.dto.WorkflowResponse;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CRUD de workflows com isolamento por usuário.
 *
 * <p>Toda leitura/mutação passa pelo filtro {@code user_id} vindo do token
 * ({@link CurrentUser}) — um UUID de id conhecido <b>não</b> é autorização
 * (IDOR): id inexistente e id de outro usuário produzem o mesmo 404
 * ({@link ResourceNotFoundException}, anti-enumeração). O dono nunca é lido do
 * request.
 */
@Service
public class WorkflowService {

    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final CurrentUser currentUser;

    public WorkflowService(WorkflowRepository workflowRepository,
            UserRepository userRepository,
            CurrentUser currentUser) {
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.currentUser = currentUser;
    }

    /** Cria em DRAFT (default do enum/schema); o cliente nunca envia status. */
    @Transactional
    public WorkflowResponse create(WorkflowRequest request) {
        Workflow workflow = new Workflow();
        workflow.setUser(authenticatedUser());
        workflow.setName(normalizeName(request.name()));
        workflow.setDescription(normalizeDescription(request.description()));
        workflow.setStatus(WorkflowStatus.DRAFT);
        return WorkflowResponse.from(workflowRepository.saveAndFlush(workflow));
    }

    @Transactional(readOnly = true)
    public Page<WorkflowResponse> list(Pageable pageable) {
        return workflowRepository
                .findAllByUser_Id(currentUser.getUserId(), pageable)
                .map(WorkflowResponse::from);
    }

    @Transactional(readOnly = true)
    public WorkflowResponse get(UUID id) {
        return WorkflowResponse.from(findOwnedWorkflow(id));
    }

    /**
     * PUT = substituição dos campos editáveis: altera APENAS name/description.
     * Status, dono e createdAt permanecem intactos (e o cliente nem os envia).
     */
    @Transactional
    public WorkflowResponse update(UUID id, WorkflowRequest request) {
        Workflow workflow = findOwnedWorkflow(id);
        workflow.setName(normalizeName(request.name()));
        workflow.setDescription(normalizeDescription(request.description()));
        // flush aqui dentro: @PreUpdate roda antes do mapeamento → updatedAt coerente na resposta
        workflowRepository.flush();
        return WorkflowResponse.from(workflow);
    }

    /**
     * Apaga o workflow (versões descem em cascata via FK ON DELETE CASCADE).
     * Se existem execuções, a FK RESTRICT recusa a remoção →
     * {@link WorkflowHasExecutionsException} (409) em vez de estourar 500.
     */
    @Transactional
    public void delete(UUID id) {
        Workflow workflow = findOwnedWorkflow(id);
        workflowRepository.delete(workflow);
        try {
            // o DELETE real só sai no flush: forçá-lo aqui deixa a violação visível dentro do método
            workflowRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new WorkflowHasExecutionsException();
        }
    }

    /** Ownership lookup: id inexistente OU de outro usuário → mesmo 404 genérico. */
    private Workflow findOwnedWorkflow(UUID id) {
        return workflowRepository
                .findByIdAndUser_Id(id, currentUser.getUserId())
                .orElseThrow(ResourceNotFoundException::new);
    }

    /**
     * Usuário real do banco a partir do sub do JWT — mesma leitura de
     * {@code AuthService.me}: usuário sumido com token ainda válido → 401.
     */
    private User authenticatedUser() {
        return userRepository.findById(currentUser.getUserId())
                .orElseThrow(InvalidTokenException::new);
    }

    private static String normalizeName(String name) {
        return name == null ? null : name.trim();
    }

    private static String normalizeDescription(String description) {
        return description == null || description.isBlank() ? null : description.trim();
    }
}
