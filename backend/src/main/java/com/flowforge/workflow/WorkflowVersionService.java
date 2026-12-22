package com.flowforge.workflow;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import com.flowforge.auth.exception.ResourceNotFoundException;
import com.flowforge.auth.security.CurrentUser;
import com.flowforge.domain.enums.WorkflowVersionStatus;
import com.flowforge.domain.model.Connection;
import com.flowforge.domain.model.Node;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
import com.flowforge.domain.repository.ConnectionRepository;
import com.flowforge.domain.repository.NodeRepository;
import com.flowforge.domain.repository.WorkflowRepository;
import com.flowforge.domain.repository.WorkflowVersionRepository;
import com.flowforge.workflow.dto.ConnectionDTO;
import com.flowforge.workflow.dto.NodeDTO;
import com.flowforge.workflow.dto.ValidationResult;
import com.flowforge.workflow.dto.WorkflowVersionGraphDataDTO;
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
 * <p><b>Metadados de versão imutáveis por contrato.</b> Não há edição de
 * número/status de versão e não há DELETE de versão: a única remoção é a
 * exclusão do workflow, em cascata. Nenhuma transição além de
 * {@code DRAFT → ACTIVE} existe — ACTIVE não volta para DRAFT.
 *
 * <p><b>Grafo editável só em DRAFT.</b> Nós e conexões de uma versão são
 * lidos/gravados via {@link #getGraphData}/{@link #saveGraphData}, mas a gravação
 * é exclusiva de versões {@code DRAFT}: um ACTIVE/ARCHIVED tem o grafo congelado
 * ({@link WorkflowVersionNotEditableException} — 409; histórico publicado é
 * imutável). Payload inválido (mismatch de versão, dados inconsistentes) →
 * {@link InvalidGraphDataException} (400).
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

    /** Limite das colunas VARCHAR(100) de node_key/node_type — validado antes do persist. */
    private static final int MAX_GRAPH_TEXT_LENGTH = 100;

    private final WorkflowRepository workflowRepository;
    private final WorkflowVersionRepository workflowVersionRepository;
    private final NodeRepository nodeRepository;
    private final ConnectionRepository connectionRepository;
    private final CurrentUser currentUser;
    private final WorkflowValidationService validationService;

    public WorkflowVersionService(WorkflowRepository workflowRepository,
            WorkflowVersionRepository workflowVersionRepository,
            NodeRepository nodeRepository,
            ConnectionRepository connectionRepository,
            CurrentUser currentUser,
            WorkflowValidationService validationService) {
        this.workflowRepository = workflowRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.nodeRepository = nodeRepository;
        this.connectionRepository = connectionRepository;
        this.currentUser = currentUser;
        this.validationService = validationService;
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
     * Recupera os dados completos do grafo (nós e conexões) para uma versão de workflow.
     * Valida a ownership antes de retornar os dados.
     */
    @Transactional(readOnly = true)
    public WorkflowVersionGraphDataDTO getGraphData(UUID workflowId, UUID versionId) {
        WorkflowVersion version = findOwnedVersion(workflowId, versionId);
        
        // Busca todos os nós da versão
        List<Node> nodes = nodeRepository.findByWorkflowVersion_Id(version.getId());
        List<NodeDTO> nodeDTOs = nodes.stream()
                .map(node -> new NodeDTO(
                        node.getId(),
                        node.getNodeKey(),
                        node.getNodeType(),
                        node.getPositionX(),
                        node.getPositionY(),
                        node.getConfig()))
                .collect(Collectors.toList());
        
        // Busca todas as conexões da versão
        List<Connection> connections = connectionRepository.findByWorkflowVersionId(version.getId());
        List<ConnectionDTO> connectionDTOs = connections.stream()
                .map(connection -> new ConnectionDTO(
                        connection.getId(),
                        connection.getWorkflowVersionId(),
                        connection.getSourceNodeId(),
                        connection.getTargetNodeId(),
                        connection.getSourceHandle(),
                        connection.getTargetHandle(),
                        connection.getMetadata()))
                .collect(Collectors.toList());
        
        return new WorkflowVersionGraphDataDTO(version.getId(), nodeDTOs, connectionDTOs);
    }

    /**
     * Salva os dados completos do grafo (nós e conexões) para uma versão de workflow.
     * Substitui completamente os dados existentes por novos dados (delete + reinsert,
     * na ordem: conexões → nós → nós → conexões).
     *
     * <p>Restrições: a versão precisa ser {@code DRAFT} (saiu do estado →
     * {@link WorkflowVersionNotEditableException}, 409) e o
     * {@code workflowVersionId} do body precisa bater com o da URL (mismatch →
     * {@link InvalidGraphDataException}, 400). Os ids vindos do cliente são
     * preservados no persist — conexões referenciam nós por UUID puro, então
     * trocar os ids quebraria o grafo.
     *
     * @return o grafo recém-gravado, relido do banco após o flush
     */
    @Transactional
    public WorkflowVersionGraphDataDTO saveGraphData(UUID workflowId, UUID versionId, WorkflowVersionGraphDataDTO graphData) {
        // Valida ownership
        WorkflowVersion version = findOwnedVersion(workflowId, versionId);

        // Somente DRAFT é editável: versão publicada/arquivada não aceita novo grafo.
        // Conflito de ESTADO (a versão mudou depois que o editor a abriu) → 409.
        if (version.getStatus() != WorkflowVersionStatus.DRAFT) {
            throw new WorkflowVersionNotEditableException();
        }

        // Valida que o workflowVersionId no DTO corresponde ao solicitado → 400
        if (!version.getId().equals(graphData.workflowVersionId())) {
            throw new InvalidGraphDataException(
                    "workflowVersionId in graph data does not match the requested version");
        }

        // Valida integridade dos dados → 400
        validateGraphData(graphData);

        // Remove todos os nós e conexões existentes para esta versão
        connectionRepository.deleteByWorkflowVersionId(version.getId());
        nodeRepository.deleteByWorkflowVersion_Id(version.getId());
        // Os DELETEs precisam bater no banco antes dos INSERTs com os mesmos ids:
        // no mesmo flush o Hibernate agenda inserts antes de deletes, o que violaria a PK.
        connectionRepository.flush();

        // Salva todos os nós (id do cliente preservado quando presente)
        List<Node> nodesToSave = graphData.nodes().stream()
                .map(nodeDTO -> {
                    Node node = new Node();
                    if (nodeDTO.id() != null) {
                        node.assignId(nodeDTO.id());
                    }
                    node.setWorkflowVersion(version);
                    node.setNodeKey(nodeDTO.nodeKey());
                    node.setNodeType(nodeDTO.nodeType());
                    node.setPositionX(nodeDTO.positionX());
                    node.setPositionY(nodeDTO.positionY());
                    node.setConfig(nodeDTO.config());
                    return node;
                })
                .collect(Collectors.toList());
        nodeRepository.saveAll(nodesToSave);
        // As conexões não têm associação JPA com os nós (FKs compostas de UUID puro),
        // então o Hibernate não deduz a ordem dos INSERTs: os nodes precisam estar
        // no banco ANTES das connections que os referenciam.
        nodeRepository.flush();

        // Salva todas as conexões (id do cliente preservado quando presente)
        List<Connection> connectionsToSave = graphData.connections().stream()
                .map(connectionDTO -> {
                    Connection connection = new Connection();
                    if (connectionDTO.id() != null) {
                        connection.assignId(connectionDTO.id());
                    }
                    // versão dona vem do servidor: as FKs compostas
                    // (workflow_version_id, source/target_node_id) exigem a mesma versão dos nós
                    connection.setWorkflowVersionId(version.getId());
                    connection.setSourceNodeId(connectionDTO.sourceNodeId());
                    connection.setTargetNodeId(connectionDTO.targetNodeId());
                    connection.setSourceHandle(connectionDTO.sourceHandle());
                    connection.setTargetHandle(connectionDTO.targetHandle());
                    connection.setMetadata(connectionDTO.metadata());
                    return connection;
                })
                .collect(Collectors.toList());
        connectionRepository.saveAll(connectionsToSave);

        // Materializa os INSERTs antes da leitura de retorno
        connectionRepository.flush();

        // Retorna o estado persistido (ids preservados do cliente; nulos ganham id do banco)
        return getGraphData(workflowId, versionId);
    }

    /**
     * Valida os dados do grafo sem salvá-los.
     * Retorna um ValidationResult com erros e warnings (read-only, não muta).
     * - 200 com resultado para todos os estados (draft, active, archived).
     * - 404 se a versão não for encontrada ou sem permissão.
     */
    @Transactional(readOnly = true)
    public ValidationResult validate(UUID workflowId, UUID versionId, WorkflowVersionGraphDataDTO graphData) {
        // Valida ownership (404 se não existir)
        WorkflowVersion version = findOwnedVersion(workflowId, versionId);
        
        // Usa o serviço de validação separado (read-only)
        return validationService.validate(graphData, version.getId());
    }

    /**
     * Valida a integridade dos dados do grafo → {@link InvalidGraphDataException} (400).
     * Verifica:
     * - Listas de nós/conexões presentes e sem elementos {@code null}
     * - Tamanho defensivo do grafo ({@code GRAPH_TOO_LARGE}: mesmo limite de
     *   {@link WorkflowValidationService}, aplicado também à gravação para o
     *   contrato ficar coerente — a validação marca oversized como ERROR, então
     *   o save não pode persistir o que a validação rejeita)
     * - {@code nodeKey}/{@code nodeType} não-nulos, não-brancos e dentro do limite
     *   da coluna ({@value #MAX_GRAPH_TEXT_LENGTH})
     * - Não há chaves de nós duplicadas
     * - Não há ids de nós duplicados
     * - Não há ids de conexão duplicados (ids nulos são aceitos: o servidor gera)
     * - Todas as referências de nós nas conexões existem
     * - Não há self-loops
     *
     * <p>Checagens defensivas além das constraints do banco: nulo/branco/duplicata
     * que passasse aqui viraria {@code DataIntegrityViolationException} → 500 na
     * gravação. Toda rejeição é erro do PEDIDO, nunca do servidor.
     *
     * <p>Visibilidade de pacote (não {@code private}) para permitir teste unitário
     * direto, sem Spring context.
     */
    void validateGraphData(WorkflowVersionGraphDataDTO graphData) {
        if (graphData == null || graphData.nodes() == null || graphData.connections() == null) {
            throw new InvalidGraphDataException("Graph data must include nodes and connections");
        }

        // GRAPH_TOO_LARGE: mesmo contrato do endpoint /validate, aqui como 400.
        // Sem esta trava, o save aceitaria um grafo que a validação declara ERROR
        // e a versão gravada jamais passaria em uma validação futura.
        if (graphData.nodes().size() > WorkflowValidationService.MAX_NODES) {
            throw new InvalidGraphDataException("GRAPH_TOO_LARGE: graph has "
                    + graphData.nodes().size() + " nodes but the maximum allowed is "
                    + WorkflowValidationService.MAX_NODES);
        }
        if (graphData.connections().size() > WorkflowValidationService.MAX_CONNECTIONS) {
            throw new InvalidGraphDataException("GRAPH_TOO_LARGE: graph has "
                    + graphData.connections().size() + " connections but the maximum allowed is "
                    + WorkflowValidationService.MAX_CONNECTIONS);
        }

        // Elementos das listas precisam existir: um null estouraria NPE (→500) no mapping
        for (NodeDTO node : graphData.nodes()) {
            if (node == null) {
                throw new InvalidGraphDataException("Graph data must not contain null nodes");
            }
            validateGraphNodeText(node);
        }
        for (ConnectionDTO connection : graphData.connections()) {
            if (connection == null) {
                throw new InvalidGraphDataException("Graph data must not contain null connections");
            }
        }

        // Valida duplicidade de chaves de nós
        var nodeKeys = graphData.nodes().stream()
                .map(NodeDTO::nodeKey)
                .collect(Collectors.toSet());
        if (nodeKeys.size() != graphData.nodes().size()) {
            throw new InvalidGraphDataException("Duplicate node keys found in graph data");
        }

        // Mapa de ids de nós válidos para lookup rápido (ids nulos são aceitos:
        // recebem id gerado pelo servidor e não podem ser referenciados)
        var validNodeIds = graphData.nodes().stream()
                .filter(node -> node.id() != null)
                .collect(Collectors.toMap(
                        NodeDTO::id,
                        node -> node,
                        (existing, replacement) -> { throw new InvalidGraphDataException("Duplicate node IDs found in graph data"); }));

        // Ids de conexão únicos entre si (id nulo ganha UUID do servidor no persist;
        // dois ids não-nulos iguais violariam a PK → 500 se passassem aqui)
        Set<UUID> connectionIds = new HashSet<>();
        for (ConnectionDTO connection : graphData.connections()) {
            if (connection.id() != null && !connectionIds.add(connection.id())) {
                throw new InvalidGraphDataException("Duplicate connection IDs found in graph data");
            }

            if (!validNodeIds.containsKey(connection.sourceNodeId())) {
                throw new InvalidGraphDataException("Source node ID " + connection.sourceNodeId() + " does not exist in graph data");
            }
            if (!validNodeIds.containsKey(connection.targetNodeId())) {
                throw new InvalidGraphDataException("Target node ID " + connection.targetNodeId() + " does not exist in graph data");
            }

            // Valida não auto-loop (embora isso também seja verificado pelo banco)
            if (connection.sourceNodeId().equals(connection.targetNodeId())) {
                throw new InvalidGraphDataException("Self-loop connections are not allowed");
            }
        }
    }

    /** {@code nodeKey}/{@code nodeType} obrigatórios e dentro do limite das colunas (VARCHAR 100). */
    private static void validateGraphNodeText(NodeDTO node) {
        if (isBlankOrTooLong(node.nodeKey())) {
            throw new InvalidGraphDataException("Node key must be present and at most "
                    + MAX_GRAPH_TEXT_LENGTH + " characters");
        }
        if (isBlankOrTooLong(node.nodeType())) {
            throw new InvalidGraphDataException("Node type must be present and at most "
                    + MAX_GRAPH_TEXT_LENGTH + " characters");
        }
    }

    private static boolean isBlankOrTooLong(String value) {
        return value == null || value.isBlank() || value.length() > MAX_GRAPH_TEXT_LENGTH;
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
