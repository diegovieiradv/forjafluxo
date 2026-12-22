package com.flowforge.workflow;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import com.flowforge.auth.security.CurrentUser;
import com.flowforge.domain.enums.WorkflowVersionStatus;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
import com.flowforge.domain.repository.ConnectionRepository;
import com.flowforge.domain.repository.NodeRepository;
import com.flowforge.domain.repository.WorkflowRepository;
import com.flowforge.domain.repository.WorkflowVersionRepository;
import com.flowforge.workflow.dto.ConnectionDTO;
import com.flowforge.workflow.dto.NodeDTO;
import com.flowforge.workflow.dto.WorkflowVersionGraphDataDTO;

import org.junit.jupiter.api.Test;

/**
 * Testes unitários (sem Spring context) das regras de grafo do
 * {@link WorkflowVersionService}: validação de integridade e a trava de status
 * {@code DRAFT}.
 *
 * <p>Contrato de exceções: payload inválido → {@link InvalidGraphDataException}
 * (400 no HTTP); versão que saiu de DRAFT →
 * {@link WorkflowVersionNotEditableException} (409 no HTTP). O mapeamento para
 * status é exercitado por {@code WorkflowVersionGraphIntegrationTests}; aqui só
 * a lógica pura.
 */
class WorkflowVersionGraphUnitTests {

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID WORKFLOW_ID = UUID.randomUUID();
    private static final UUID VERSION_ID = UUID.randomUUID();

    private final WorkflowRepository workflowRepository = mock(WorkflowRepository.class);
    private final WorkflowVersionRepository workflowVersionRepository = mock(WorkflowVersionRepository.class);
    private final CurrentUser currentUser = mock(CurrentUser.class);

    private final WorkflowVersionService service = new WorkflowVersionService(
            workflowRepository,
            workflowVersionRepository,
            mock(NodeRepository.class),
            mock(ConnectionRepository.class),
            currentUser,
            mock(com.flowforge.workflow.WorkflowValidationService.class));

    // ------------------------------------------------------------------
    // validateGraphData
    // ------------------------------------------------------------------

    @Test
    void validGraphPassesValidation() {
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(a, "start"), node(b, "http")),
                List.of(connection(a, b)));

        assertThatCode(() -> service.validateGraphData(graph)).doesNotThrowAnyException();
    }

    @Test
    void emptyGraphPassesValidation() {
        WorkflowVersionGraphDataDTO graph = graph(List.of(), List.of());

        assertThatCode(() -> service.validateGraphData(graph)).doesNotThrowAnyException();
    }

    @Test
    void duplicateNodeKeysAreRejected() {
        UUID a = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(a, "same-key"), node(UUID.randomUUID(), "same-key")),
                List.of());

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Duplicate node keys found in graph data");
    }

    @Test
    void duplicateNodeIdsAreRejected() {
        UUID duplicated = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(duplicated, "one"), node(duplicated, "two")),
                List.of());

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Duplicate node IDs found in graph data");
    }

    @Test
    void duplicateConnectionIdsAreRejected() {
        // ids de conexão duplicados violariam a PK no persist (→500); aqui viram 400
        UUID duplicatedId = UUID.randomUUID();
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(a, "one"), node(b, "two")),
                List.of(new ConnectionDTO(duplicatedId, VERSION_ID, a, b, null, null, null),
                        new ConnectionDTO(duplicatedId, VERSION_ID, b, a, null, null, null)));

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Duplicate connection IDs found in graph data");
    }

    @Test
    void nullNodeElementsAreRejected() {
        WorkflowVersionGraphDataDTO graph = graph(
                Arrays.asList(node(UUID.randomUUID(), "ok"), null),
                List.of());

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Graph data must not contain null nodes");
    }

    @Test
    void nullConnectionElementsAreRejected() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(UUID.randomUUID(), "ok")),
                Arrays.asList(null, connection(UUID.randomUUID(), UUID.randomUUID())));

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Graph data must not contain null connections");
    }

    @Test
    void blankOrNullNodeKeyIsRejected() {
        NodeDTO nullKey = new NodeDTO(UUID.randomUUID(), null, "http", 0, 0, Map.of());
        NodeDTO blankKey = new NodeDTO(UUID.randomUUID(), "   ", "http", 0, 0, Map.of());

        assertThatThrownBy(() -> service.validateGraphData(graph(List.of(nullKey), List.of())))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("Node key must be present");
        assertThatThrownBy(() -> service.validateGraphData(graph(List.of(blankKey), List.of())))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("Node key must be present");
    }

    @Test
    void blankOrNullNodeTypeIsRejected() {
        NodeDTO nullType = new NodeDTO(UUID.randomUUID(), "key", null, 0, 0, Map.of());
        NodeDTO blankType = new NodeDTO(UUID.randomUUID(), "key", " ", 0, 0, Map.of());

        assertThatThrownBy(() -> service.validateGraphData(graph(List.of(nullType), List.of())))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("Node type must be present");
        assertThatThrownBy(() -> service.validateGraphData(graph(List.of(blankType), List.of())))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("Node type must be present");
    }

    @Test
    void overlongNodeKeyOrTypeIsRejected() {
        String overlong = "x".repeat(101);
        NodeDTO longKey = new NodeDTO(UUID.randomUUID(), overlong, "http", 0, 0, Map.of());
        NodeDTO longType = new NodeDTO(UUID.randomUUID(), "key", overlong, 0, 0, Map.of());

        assertThatThrownBy(() -> service.validateGraphData(graph(List.of(longKey), List.of())))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("Node key must be present");
        assertThatThrownBy(() -> service.validateGraphData(graph(List.of(longType), List.of())))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("Node type must be present");
    }

    @Test
    void connectionPointingToUnknownSourceNodeIsRejected() {
        UUID known = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(known, "known")),
                List.of(connection(UUID.randomUUID(), known)));

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("does not exist in graph data");
    }

    @Test
    void connectionPointingToUnknownTargetNodeIsRejected() {
        UUID known = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(known, "known")),
                List.of(connection(known, UUID.randomUUID())));

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("does not exist in graph data");
    }

    @Test
    void selfLoopConnectionIsRejected() {
        UUID a = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(node(a, "lonely")),
                List.of(connection(a, a)));

        assertThatThrownBy(() -> service.validateGraphData(graph))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Self-loop connections are not allowed");
    }

    @Test
    void missingNodeOrConnectionListsAreRejected() {
        WorkflowVersionGraphDataDTO missingConnections = new WorkflowVersionGraphDataDTO(
                VERSION_ID, List.of(node(UUID.randomUUID(), "only-node")), null);
        WorkflowVersionGraphDataDTO missingNodes = new WorkflowVersionGraphDataDTO(
                VERSION_ID, null, List.of());

        assertThatThrownBy(() -> service.validateGraphData(missingConnections))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Graph data must include nodes and connections");
        assertThatThrownBy(() -> service.validateGraphData(missingNodes))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Graph data must include nodes and connections");
    }

    @Test
    void nodeWithoutIdIsAcceptedButCannotBeReferencedByConnections() {
        // id nulo: o servidor gera um no persist; a conexão não pode apontar para ele
        NodeDTO nodeWithoutId = new NodeDTO(null, "no-id-yet", "http", 1, 2, Map.of());
        WorkflowVersionGraphDataDTO unreferenced = graph(List.of(nodeWithoutId), List.of());

        assertThatCode(() -> service.validateGraphData(unreferenced)).doesNotThrowAnyException();

        UUID other = UUID.randomUUID();
        WorkflowVersionGraphDataDTO referenced = new WorkflowVersionGraphDataDTO(
                VERSION_ID,
                List.of(nodeWithoutId, node(other, "anchor")),
                List.of(connection(other, null)));
        assertThatThrownBy(() -> service.validateGraphData(referenced))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessageContaining("does not exist in graph data");
    }

    // ------------------------------------------------------------------
    // trava DRAFT em saveGraphData
    // ------------------------------------------------------------------

    @Test
    void saveGraphDataOnPublishedVersionIsRejected() {
        stubOwnedVersion(WorkflowVersionStatus.ACTIVE);

        // conflito de ESTADO → 409 no HTTP (não é erro do payload)
        assertThatThrownBy(() -> service.saveGraphData(WORKFLOW_ID, VERSION_ID,
                graph(List.of(), List.of())))
                .isInstanceOf(WorkflowVersionNotEditableException.class)
                .hasMessage("Workflow version is not editable");
    }

    @Test
    void saveGraphDataOnDraftVersionIsAllowedToReachValidation() {
        stubOwnedVersion(WorkflowVersionStatus.DRAFT);

        // grafo inválido (chave duplicada) progride até a validação — ou seja,
        // a trava de status não bloqueou um DRAFT
        assertThatThrownBy(() -> service.saveGraphData(WORKFLOW_ID, VERSION_ID, graph(
                List.of(node(UUID.randomUUID(), "dup"), node(UUID.randomUUID(), "dup")),
                List.of())))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("Duplicate node keys found in graph data");
    }

    @Test
    void saveGraphDataWithMismatchedVersionIdIsRejected() {
        stubOwnedVersion(WorkflowVersionStatus.DRAFT);
        WorkflowVersionGraphDataDTO foreignVersion = new WorkflowVersionGraphDataDTO(
                UUID.randomUUID(), List.of(), List.of());

        assertThatThrownBy(() -> service.saveGraphData(WORKFLOW_ID, VERSION_ID, foreignVersion))
                .isInstanceOf(InvalidGraphDataException.class)
                .hasMessage("workflowVersionId in graph data does not match the requested version");
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private void stubOwnedVersion(WorkflowVersionStatus status) {
        WorkflowVersion version = mock(WorkflowVersion.class);
        when(version.getId()).thenReturn(VERSION_ID);
        when(version.getStatus()).thenReturn(status);

        when(currentUser.getUserId()).thenReturn(USER_ID);
        when(workflowRepository.findByIdAndUser_Id(WORKFLOW_ID, USER_ID))
                .thenReturn(Optional.of(mock(Workflow.class)));
        when(workflowVersionRepository.findByWorkflow_IdAndId(WORKFLOW_ID, VERSION_ID))
                .thenReturn(Optional.of(version));
    }

    private static WorkflowVersionGraphDataDTO graph(List<NodeDTO> nodes, List<ConnectionDTO> connections) {
        return new WorkflowVersionGraphDataDTO(VERSION_ID, nodes, connections);
    }

    private static NodeDTO node(UUID id, String key) {
        return new NodeDTO(id, key, "http", 10, 20, Map.of("url", "https://example.test"));
    }

    private static ConnectionDTO connection(UUID source, UUID target) {
        return new ConnectionDTO(UUID.randomUUID(), VERSION_ID, source, target, null, null, null);
    }
}
