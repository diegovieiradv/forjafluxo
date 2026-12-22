package com.flowforge.workflow;

import java.util.UUID;

import com.flowforge.workflow.dto.WorkflowVersionGraphDataDTO;
import com.flowforge.workflow.dto.WorkflowVersionResponse;
import com.flowforge.workflow.dto.ValidationResult;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints de versionamento — só HTTP + delegação à
 * {@link WorkflowVersionService}.
 *
 * <p><b>Sem {@code @RequestBody} nos endpoints de escrita:</b> o corpo do
 * cliente não é lido nem convertido, portanto é ignorado por construção (não
 * existe binding onde mass assignment pudesse acontecer) e corpo vazio/ausente
 * também é aceito. Número de versão e status vêm sempre do servidor.
 *
 * <p>Superfície: criação (201), listagem paginada (200, sort do cliente
 * ignorado — ordenação fixa {@code versionNumber DESC}, clamp igual ao CRUD de
 * workflows), leitura por id (200/404), publicação (200/404/409) e grafo
 * (GET 200/404; POST 200/400/404/409 — 400 para payload inválido, 409 quando a
 * versão saiu de DRAFT). Não há edição, PUT/PATCH nem DELETE de versão: o
 * histórico é preservado.
 *
 * <p>Ownership (workflow + versão) vive no service; aqui só HTTP e clamp.
 * Todos os caminhos exigem Bearer ({@code SecurityConfig.anyRequest
 * .authenticated()}).
 */
@RestController
@RequestMapping("/api/workflows/{workflowId}/versions")
public class WorkflowVersionController {

    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 100;

    private static final Sort LIST_SORT = Sort.by(Sort.Order.desc("versionNumber"));

    private final WorkflowVersionService workflowVersionService;

    public WorkflowVersionController(WorkflowVersionService workflowVersionService) {
        this.workflowVersionService = workflowVersionService;
    }

    /** 201 com a versão recém-criada (DRAFT, número sequencial). Body ignorado. */
    @PostMapping
    public ResponseEntity<WorkflowVersionResponse> create(@PathVariable UUID workflowId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workflowVersionService.create(workflowId));
    }

    @GetMapping
    public ResponseEntity<Page<WorkflowVersionResponse>> list(
            @PathVariable UUID workflowId,
            @PageableDefault(size = DEFAULT_PAGE_SIZE) Pageable pageable) {
        return ResponseEntity.ok(workflowVersionService.list(workflowId, clamp(pageable)));
    }

    @GetMapping("/{versionId}")
    public ResponseEntity<WorkflowVersionResponse> get(
            @PathVariable UUID workflowId,
            @PathVariable UUID versionId) {
        return ResponseEntity.ok(workflowVersionService.get(workflowId, versionId));
    }

    /** Única transição: DRAFT → ACTIVE (200). Já ACTIVE → 409. Body ignorado. */
    @PostMapping("/{versionId}/publish")
    public ResponseEntity<WorkflowVersionResponse> publish(
            @PathVariable UUID workflowId,
            @PathVariable UUID versionId) {
        return ResponseEntity.ok(workflowVersionService.publish(workflowId, versionId));
    }

    /**
     * Recupera os dados completos do grafo (nós e conexões) para uma versão de workflow.
     * 200 com os dados do grafo ou 404 se não encontrado ou sem permissão.
     */
    @GetMapping("/{versionId}/graph")
    public ResponseEntity<WorkflowVersionGraphDataDTO> getGraphData(
            @PathVariable UUID workflowId,
            @PathVariable UUID versionId) {
        return ResponseEntity.ok(workflowVersionService.getGraphData(workflowId, versionId));
    }

    /**
     * Salva os dados completos do grafo (nós e conexões) para uma versão de workflow.
     * Substitui completamente os dados existentes.
     * 200 com os dados do grafo salvos.
     * 400 se os dados forem inválidos (mismatch de workflowVersionId, grafo inconsistente).
     * 404 se a versão não for encontrada ou sem permissão.
     * 409 se a versão não for mais DRAFT (histórico congelado).
     */
    @PostMapping("/{versionId}/graph")
    public ResponseEntity<WorkflowVersionGraphDataDTO> saveGraphData(
            @PathVariable UUID workflowId,
            @PathVariable UUID versionId,
            @RequestBody WorkflowVersionGraphDataDTO graphData) {
        return ResponseEntity.ok(workflowVersionService.saveGraphData(workflowId, versionId, graphData));
    }

    /**
     * Valida os dados do grafo sem salvar.
     * 200 com o resultado da validação (valid=true se sem erros) — inclusive
     * para grafos acima do limite defensivo, que respondem com issue ERROR de
     * código estável {@code GRAPH_TOO_LARGE} ({@link WorkflowValidationService}).
     * 401 sem Bearer; 404 se a versão não for encontrada ou sem permissão.
     * Não exige status DRAFT: DRAFT/ACTIVE/ARCHIVED validam normalmente (200).
     */
    @PostMapping("/{versionId}/validate")
    public ResponseEntity<ValidationResult> validate(
            @PathVariable UUID workflowId,
            @PathVariable UUID versionId,
            @RequestBody WorkflowVersionGraphDataDTO graphData) {
        return ResponseEntity.ok(workflowVersionService.validate(workflowId, versionId, graphData));
    }

    /** Clamp de size [1, 100] + página nunca negativa + ordenação fixa da API. */
    private static Pageable clamp(Pageable pageable) {
        int size = Math.min(Math.max(pageable.getPageSize(), 1), MAX_PAGE_SIZE);
        int page = Math.max(pageable.getPageNumber(), 0);
        return PageRequest.of(page, size, LIST_SORT);
    }
}
