package com.flowforge.workflow;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowforge.workflow.dto.ConnectionDTO;
import com.flowforge.workflow.dto.NodeDTO;
import com.flowforge.workflow.dto.ValidationIssue;
import com.flowforge.workflow.dto.ValidationResult;
import com.flowforge.workflow.dto.WorkflowVersionGraphDataDTO;
import com.flowforge.workflow.enums.Severity;

import org.junit.jupiter.api.Test;

/**
 * Testes unitários puros (sem Spring context, sem mocks) do
 * {@link WorkflowValidationService}: o serviço é instanciado diretamente.
 *
 * <p>Cobre as regras estruturais (E*), de configuração (T*), os limites
 * defensivos {@code GRAPH_TOO_LARGE} e a garantia de que a validação é
 * read-only (não muta o DTO de entrada e não possui repositório).
 *
 * <p>O comportamento por STATUS da versão (DRAFT/ACTIVE/ARCHIVED → 200) não
 * vive aqui: é regra do endpoint/cadeia de ownership e é exercitado por
 * {@code WorkflowValidationIntegrationTests}.
 */
class WorkflowValidationServiceUnitTests {

    private static final UUID VERSION_ID = UUID.randomUUID();

    private final WorkflowValidationService service = new WorkflowValidationService();

    // ------------------------------------------------------------------
    // Estruturas nulas / vazias
    // ------------------------------------------------------------------

    @Test
    void nullGraphIsNullGraphError() {
        ValidationResult nullDto = service.validate(null, VERSION_ID);
        assertThat(codes(nullDto.errors())).containsExactly("NULL_GRAPH");
        assertThat(nullDto.valid()).isFalse();

        ValidationResult nullConnections = service.validate(
                new WorkflowVersionGraphDataDTO(VERSION_ID, List.of(trigger(null, "t")), null),
                VERSION_ID);
        assertThat(codes(nullConnections.errors())).containsExactly("NULL_GRAPH");
    }

    @Test
    void emptyGraphIsEmptyGraphError() {
        ValidationResult result = service.validate(graph(List.of(), List.of()), VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(result.errors()).hasSize(1);
        assertThat(result.errors().get(0).code()).isEqualTo("EMPTY_GRAPH");
        assertThat(result.errors().get(0).severity()).isEqualTo(Severity.ERROR);
        assertThat(result.versionId()).isEqualTo(VERSION_ID);
        assertThat(result.validatedAt()).isNotNull();
    }

    @Test
    void nullElementsInNodesAndConnectionsAreErrorsWithoutException() {
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                Arrays.asList(trigger(t, "t"), http(h, "h"), null),
                Arrays.asList(null, connection(UUID.randomUUID(), t, h)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsExactly("NULL_ELEMENT", "NULL_ELEMENT");
        assertThat(result.errors()).allMatch(i -> i.severity() == Severity.ERROR);
    }

    // ------------------------------------------------------------------
    // Tipos de nó
    // ------------------------------------------------------------------

    @Test
    void missingNodeTypeNullOrBlankIsError() {
        UUID nullType = UUID.randomUUID();
        UUID blankType = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(new NodeDTO(nullType, "sem-tipo", null, 0, 0, Map.of()),
                        new NodeDTO(blankType, "branco", "   ", 0, 0, Map.of())),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        List<ValidationIssue> missing = result.errors().stream()
                .filter(i -> "MISSING_NODE_TYPE".equals(i.code()))
                .toList();
        assertThat(missing).hasSize(2);
        // identificação determinística do nó na mensagem (nodeKey, sem depender de id)
        assertThat(missing.get(0).message()).contains("node 'sem-tipo'");
        assertThat(missing.get(1).message()).contains("node 'branco'");
        assertThat(missing).allMatch(i -> i.severity() == Severity.ERROR);
    }

    @Test
    void invalidNodeTypeIsError() {
        UUID n = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(new NodeDTO(n, "estranho", "tipoInexistente", 0, 0, Map.of())),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsOnly("INVALID_NODE_TYPE", "ORPHAN_NODE");
        ValidationIssue invalidType = result.errors().stream()
                .filter(i -> "INVALID_NODE_TYPE".equals(i.code()))
                .findFirst()
                .orElseThrow();
        assertThat(invalidType.nodeId()).isEqualTo(n);
        assertThat(invalidType.message()).contains("tipoInexistente").contains("manualTrigger");
    }

    @Test
    void duplicateNodeKeyIsError() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(UUID.randomUUID(), "mesma-chave"), trigger(UUID.randomUUID(), "mesma-chave")),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).contains("DUPLICATE_NODE_KEY");
    }

    @Test
    void nodeWithoutIdGetsStableIndexBasedReferenceInMessages() {
        // id null + nodeType nulo: a mensagem usa a posição na lista, sem NPE
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(new NodeDTO(null, null, null, 0, 0, Map.of())),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(codes(result.errors())).containsExactly("MISSING_NODE_TYPE");
        assertThat(result.errors().get(0).message()).contains("node at index 0");
    }

    @Test
    void connectionIntoNodeWithNullTypeDoesNotThrowNorFlagTrigger() {
        // regressão: Set.of().contains(null) lança NPE — nodeType nulo no target
        // não pode explodir nem virar TRIGGER_HAS_INPUT
        UUID t = UUID.randomUUID();
        UUID n = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), new NodeDTO(n, "sem-tipo", null, 0, 0, Map.of())),
                List.of(connection(UUID.randomUUID(), t, n)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsExactly("MISSING_NODE_TYPE");
    }

    // ------------------------------------------------------------------
    // Ciclos (E10) — self-loop, 2, 3+, componente desconectado e múltiplos ciclos
    // ------------------------------------------------------------------

    @Test
    void selfLoopIsCycleDetected() {
        UUID t = UUID.randomUUID();
        UUID n = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(n, "loop")),
                List.of(connection(UUID.randomUUID(), t, n),
                        connection(UUID.randomUUID(), n, n)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsExactly("CYCLE_DETECTED");
        assertThat(result.errors().get(0).message()).contains("loop -> loop");
        assertThat(result.errors().get(0).nodeId()).isEqualTo(n);
    }

    @Test
    void twoNodeCycleIsDetected() {
        UUID t = UUID.randomUUID();
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(a, "a"), http(b, "b")),
                List.of(connection(UUID.randomUUID(), t, a),
                        connection(UUID.randomUUID(), a, b),
                        connection(UUID.randomUUID(), b, a)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(codes(result.errors())).containsExactly("CYCLE_DETECTED");
        // qualquer rotação do ciclo a <-> b (a ordem do HashMap decide o ponto de partida)
        assertThat(result.errors().get(0).message())
                .isIn("Cycle detected in graph: a -> b -> a", "Cycle detected in graph: b -> a -> b");
    }

    @Test
    void threeNodeCycleIsDetected() {
        UUID t = UUID.randomUUID();
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        UUID c = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(a, "a"), http(b, "b"), http(c, "c")),
                List.of(connection(UUID.randomUUID(), t, a),
                        connection(UUID.randomUUID(), a, b),
                        connection(UUID.randomUUID(), b, c),
                        connection(UUID.randomUUID(), c, a)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(codes(result.errors())).containsExactly("CYCLE_DETECTED");
        // a rotação do caminho depende do ponto de partida do DFS (ordem do HashMap):
        // qualquer rotação do ciclo a -> b -> c -> a é aceitável
        assertThat(result.errors().get(0).message()).isIn(
                "Cycle detected in graph: a -> b -> c -> a",
                "Cycle detected in graph: b -> c -> a -> b",
                "Cycle detected in graph: c -> a -> b -> c");
    }

    @Test
    void cycleInDisconnectedComponentIsStillDetected() {
        // componente principal acíclico (t -> a) + componente desconectado com ciclo (x <-> y)
        UUID t = UUID.randomUUID();
        UUID a = UUID.randomUUID();
        UUID x = UUID.randomUUID();
        UUID y = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(a, "a"), http(x, "x"), http(y, "y")),
                List.of(connection(UUID.randomUUID(), t, a),
                        connection(UUID.randomUUID(), x, y),
                        connection(UUID.randomUUID(), y, x)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        // o ciclo do componente isolado não pode ser engolido pelo "primeiro ciclo"
        assertThat(codes(result.errors()))
                .containsExactly("ORPHAN_NODE", "ORPHAN_NODE", "CYCLE_DETECTED");
    }

    @Test
    void everyCycleIsReportedAcrossDisconnectedComponents() {
        // regressão (mutação provada pelo Tester): se o DFS voltasse a "break"
        // após o primeiro ciclo, só UMA issue CYCLE_DETECTED sairia e este teste
        // falharia. Cenário: componente principal acíclico (t -> a) + DOIS
        // componentes desconectados, cada um com seu próprio ciclo (x <-> y,
        // p <-> q) — nenhum dos dois ciclos pode ser engolido pelo outro.
        UUID t = UUID.randomUUID();
        UUID a = UUID.randomUUID();
        UUID x = UUID.randomUUID();
        UUID y = UUID.randomUUID();
        UUID p = UUID.randomUUID();
        UUID q = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(a, "a"), http(x, "x"), http(y, "y"),
                        http(p, "p"), http(q, "q")),
                List.of(connection(UUID.randomUUID(), t, a),
                        connection(UUID.randomUUID(), x, y),
                        connection(UUID.randomUUID(), y, x),
                        connection(UUID.randomUUID(), p, q),
                        connection(UUID.randomUUID(), q, p)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        // ordem determinística: os 4 ORPHAN_NODE na ordem da lista de nós
        // (x, y, p, q) e sempre ANTES dos ciclos; os 2 CYCLE_DETECTED vêm depois.
        assertThat(codes(result.errors())).containsExactly(
                "ORPHAN_NODE", "ORPHAN_NODE", "ORPHAN_NODE", "ORPHAN_NODE",
                "CYCLE_DETECTED", "CYCLE_DETECTED");
        // os 4 nós dos componentes com ciclo são exatamente os órfãos reportados
        assertThat(result.errors().stream()
                .filter(i -> "ORPHAN_NODE".equals(i.code()))
                .map(ValidationIssue::nodeId).toList())
                .containsExactly(x, y, p, q);
        // exatamente 2 issues de ciclo — um por componente desconectado
        List<String> cycleMessages = result.errors().stream()
                .filter(i -> "CYCLE_DETECTED".equals(i.code()))
                .map(ValidationIssue::message)
                .toList();
        assertThat(cycleMessages).hasSize(2);
        // qualquer rotação de cada ciclo (a ordem do HashMap decide o ponto de partida)
        assertThat(cycleMessages).anyMatch(m -> m.equals("Cycle detected in graph: x -> y -> x")
                || m.equals("Cycle detected in graph: y -> x -> y"));
        assertThat(cycleMessages).anyMatch(m -> m.equals("Cycle detected in graph: p -> q -> p")
                || m.equals("Cycle detected in graph: q -> p -> q"));
    }

    // ------------------------------------------------------------------
    // Alcançabilidade (E4) e gatilhos (E2/E3/E7)
    // ------------------------------------------------------------------

    @Test
    void nodeUnreachableFromTriggerIsOrphanError() {
        UUID t = UUID.randomUUID();
        UUID lonely = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(lonely, "solitario")),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsExactly("ORPHAN_NODE");
        assertThat(result.errors().get(0).nodeId()).isEqualTo(lonely);
        assertThat(result.errors().get(0).message()).contains("node 'solitario'");
    }

    @Test
    void connectionIntoTriggerIsTriggerHasInputError() {
        UUID t1 = UUID.randomUUID();
        UUID t2 = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        UUID backEdge = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t1, "t1"), trigger(t2, "t2"), http(h, "h")),
                List.of(connection(UUID.randomUUID(), t1, h),
                        connection(backEdge, h, t2)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsExactly("TRIGGER_HAS_INPUT");
        assertThat(result.errors().get(0).nodeId()).isEqualTo(t2);
        assertThat(result.errors().get(0).edgeId()).isEqualTo(backEdge);
    }

    @Test
    void multipleTriggersIsWarningNotError() {
        UUID t1 = UUID.randomUUID();
        UUID t2 = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t1, "t1"), trigger(t2, "t2"), http(h, "h")),
                List.of(connection(UUID.randomUUID(), t1, h)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isTrue();
        assertThat(result.errors()).isEmpty();
        assertThat(codes(result.warnings())).containsExactly("MULTIPLE_TRIGGERS");
        assertThat(result.warnings().get(0).severity()).isEqualTo(Severity.WARNING);
    }

    @Test
    void noTriggerIsWarningPlusOrphanError() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(http(UUID.randomUUID(), "so-http")),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.warnings())).containsExactly("NO_TRIGGER");
        assertThat(result.warnings().get(0).severity()).isEqualTo(Severity.WARNING);
        assertThat(codes(result.errors())).containsExactly("ORPHAN_NODE");
    }

    // ------------------------------------------------------------------
    // Conexões apontando para nós inexistentes / malformadas
    // ------------------------------------------------------------------

    @Test
    void connectionToUnknownSourceAndTargetAreBothReported() {
        UUID t = UUID.randomUUID();
        UUID edgeId = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t")),
                List.of(new ConnectionDTO(edgeId, VERSION_ID, UUID.randomUUID(), UUID.randomUUID(), null, null, null)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsExactly("INVALID_SOURCE_NODE", "INVALID_TARGET_NODE");
        assertThat(result.errors()).allMatch(i -> edgeId.equals(i.edgeId()));
    }

    @Test
    void connectionWithNullSourceOrTargetIsReportedWithoutException() {
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(h, "h")),
                List.of(new ConnectionDTO(UUID.randomUUID(), VERSION_ID, null, h, null, null, null),
                        new ConnectionDTO(UUID.randomUUID(), VERSION_ID, t, null, null, null, null),
                        connection(UUID.randomUUID(), t, h)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(codes(result.errors())).containsExactly("INVALID_SOURCE_NODE", "INVALID_TARGET_NODE");
        // TRIGGER_HAS_INPUT não dispara nem explode: sem target conhecido não há trigger a apontar
        assertThat(codes(result.errors())).doesNotContain("TRIGGER_HAS_INPUT");
    }

    // ------------------------------------------------------------------
    // Config de nós (T*)
    // ------------------------------------------------------------------

    @Test
    void webhookTriggerRequiresHttpMethod() {
        UUID n = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(new NodeDTO(n, "wh", "webhookTrigger", 0, 0, Map.of())),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(codes(result.errors())).containsExactly("MISSING_HTTP_METHOD");
        assertThat(result.errors().get(0).nodeId()).isEqualTo(n);
    }

    @Test
    void webhookTriggerWithInvalidHttpMethodIsError() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(new NodeDTO(UUID.randomUUID(), "wh", "webhookTrigger", 0, 0,
                        Map.of("httpMethod", "GETT"))),
                List.of());

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(codes(result.errors())).containsExactly("INVALID_HTTP_METHOD");
    }

    @Test
    void webhookTriggerWithValidHttpMethodPasses() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(new NodeDTO(UUID.randomUUID(), "wh", "webhookTrigger", 0, 0,
                        Map.of("httpMethod", "POST"))),
                List.of());

        assertThat(service.validate(graph, VERSION_ID).valid()).isTrue();
    }

    @Test
    void httpRequestWithInvalidUrlIsError() {
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"),
                        new NodeDTO(h, "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "GET", "url", "ftp://example.test"))),
                List.of(connection(UUID.randomUUID(), t, h)));

        assertThat(codes(service.validate(graph, VERSION_ID).errors())).contains("INVALID_URL");
    }

    @Test
    void httpRequestRequiresHttpMethod() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(UUID.randomUUID(), "t"),
                        new NodeDTO(UUID.randomUUID(), "h", "httpRequest", 0, 0, Map.of())),
                List.of());

        assertThat(codes(service.validate(graph, VERSION_ID).errors())).contains("MISSING_HTTP_METHOD");
    }

    @Test
    void httpRequestWithInvalidHttpMethodIsError() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(UUID.randomUUID(), "t"),
                        new NodeDTO(UUID.randomUUID(), "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "FETCH"))),
                List.of());

        assertThat(codes(service.validate(graph, VERSION_ID).errors())).contains("INVALID_HTTP_METHOD");
    }

    @Test
    void httpRequestWithTimeoutOutOfRangeOrNonNumericIsError() {
        WorkflowVersionGraphDataDTO tooSmall = graph(
                List.of(trigger(UUID.randomUUID(), "t"),
                        new NodeDTO(UUID.randomUUID(), "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "GET", "timeoutMs", 0))),
                List.of());
        WorkflowVersionGraphDataDTO tooLarge = graph(
                List.of(trigger(UUID.randomUUID(), "t"),
                        new NodeDTO(UUID.randomUUID(), "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "GET", "timeoutMs", 300001))),
                List.of());
        WorkflowVersionGraphDataDTO notANumber = graph(
                List.of(trigger(UUID.randomUUID(), "t"),
                        new NodeDTO(UUID.randomUUID(), "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "GET", "timeoutMs", "ten seconds"))),
                List.of());

        assertThat(codes(service.validate(tooSmall, VERSION_ID).errors())).contains("INVALID_TIMEOUT");
        assertThat(codes(service.validate(tooLarge, VERSION_ID).errors())).contains("INVALID_TIMEOUT");
        assertThat(codes(service.validate(notANumber, VERSION_ID).errors())).contains("INVALID_TIMEOUT");

        UUID vt = UUID.randomUUID();
        UUID vh = UUID.randomUUID();
        WorkflowVersionGraphDataDTO valid = graph(
                List.of(trigger(vt, "t"),
                        new NodeDTO(vh, "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "GET", "timeoutMs", 300000))),
                List.of(connection(UUID.randomUUID(), vt, vh)));
        assertThat(service.validate(valid, VERSION_ID).valid()).isTrue();
    }

    @Test
    void httpRequestWithTooManyHeadersIsError() {
        List<Map<String, Object>> headers = new ArrayList<>();
        for (int i = 0; i <= 50; i++) {
            headers.add(Map.of("key", "h" + i, "value", "v" + i));
        }
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(UUID.randomUUID(), "t"),
                        new NodeDTO(UUID.randomUUID(), "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "GET", "headers", headers))),
                List.of());

        assertThat(codes(service.validate(graph, VERSION_ID).errors())).contains("TOO_MANY_HEADERS");
    }

    @Test
    void httpRequestHeaderWithValueButNoKeyIsError() {
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(UUID.randomUUID(), "t"),
                        new NodeDTO(UUID.randomUUID(), "h", "httpRequest", 0, 0,
                                Map.of("httpMethod", "GET",
                                        "headers", List.of(Map.of("key", "  ", "value", "v"))))),
                List.of());

        assertThat(codes(service.validate(graph, VERSION_ID).errors())).contains("INVALID_HEADER");
    }

    @Test
    void conditionRequiresFieldAndOperator() {
        UUID te = UUID.randomUUID();
        UUID ce = UUID.randomUUID();
        WorkflowVersionGraphDataDTO empty = graph(
                List.of(trigger(te, "t"),
                        new NodeDTO(ce, "c", "condition", 0, 0, Map.of())),
                List.of(connection(UUID.randomUUID(), te, ce)));
        assertThat(codes(service.validate(empty, VERSION_ID).errors()))
                .containsExactly("MISSING_FIELD", "MISSING_OPERATOR");

        UUID t = UUID.randomUUID();
        UUID c = UUID.randomUUID();
        WorkflowVersionGraphDataDTO complete = graph(
                List.of(trigger(t, "t"),
                        new NodeDTO(c, "c", "condition", 0, 0,
                                Map.of("field", "payload.status", "operator", "eq", "value", "ok"))),
                List.of(connection(UUID.randomUUID(), t, c)));
        assertThat(service.validate(complete, VERSION_ID).valid()).isTrue();
    }

    @Test
    void extraConfigFieldsAreAcceptedWithoutIssues() {
        Map<String, Object> triggerConfig = new HashMap<>();
        triggerConfig.put("description", "qualquer coisa");
        triggerConfig.put("retry", 3);
        Map<String, Object> httpConfig = new HashMap<>();
        httpConfig.put("httpMethod", "POST");
        httpConfig.put("url", "https://example.test");
        httpConfig.put("unknownField", "aceito");

        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(new NodeDTO(t, "t", "manualTrigger", 0, 0, triggerConfig),
                        new NodeDTO(h, "h", "httpRequest", 0, 0, httpConfig)),
                List.of(connection(UUID.randomUUID(), t, h)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.errors()).isEmpty();
        assertThat(result.warnings()).isEmpty();
        assertThat(result.valid()).isTrue();
    }

    @Test
    void fullyValidGraphReturnsValidTrue() {
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        WorkflowVersionGraphDataDTO graph = graph(
                List.of(trigger(t, "t"), http(h, "h")),
                List.of(connection(UUID.randomUUID(), t, h)));

        ValidationResult result = service.validate(graph, VERSION_ID);

        assertThat(result.valid()).isTrue();
        assertThat(result.errors()).isEmpty();
        assertThat(result.warnings()).isEmpty();
    }

    // ------------------------------------------------------------------
    // Limites defensivos (GRAPH_TOO_LARGE)
    // ------------------------------------------------------------------

    @Test
    void graphExactlyAtNodeLimitIsAccepted() {
        ValidationResult result = service.validate(chain(WorkflowValidationService.MAX_NODES, 0), VERSION_ID);

        assertThat(result.valid()).isTrue();
        assertThat(codes(result.errors())).doesNotContain("GRAPH_TOO_LARGE");
    }

    @Test
    void graphWithOneMoreNodeThanLimitIsRejectedFast() {
        int oversize = WorkflowValidationService.MAX_NODES + 1;
        ValidationResult result = service.validate(chain(oversize, 0), VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(result.errors()).hasSize(1);
        assertThat(result.errors().get(0).code()).isEqualTo("GRAPH_TOO_LARGE");
        assertThat(result.errors().get(0).severity()).isEqualTo(Severity.ERROR);
        assertThat(result.errors().get(0).message())
                .contains(String.valueOf(oversize))
                .contains(String.valueOf(WorkflowValidationService.MAX_NODES));
        // fail-fast: nenhuma análise de trigger/órfão/ciclo rodou (warnings vazios,
        // nenhum outro código de erro)
        assertThat(result.warnings()).isEmpty();
    }

    @Test
    void graphExactlyAtConnectionLimitIsAccepted() {
        ValidationResult result = service.validate(
                parallelEdges(WorkflowValidationService.MAX_CONNECTIONS), VERSION_ID);

        assertThat(result.valid()).isTrue();
        assertThat(codes(result.errors())).doesNotContain("GRAPH_TOO_LARGE");
    }

    @Test
    void graphWithOneMoreConnectionThanLimitIsRejectedFast() {
        int oversize = WorkflowValidationService.MAX_CONNECTIONS + 1;
        ValidationResult result = service.validate(parallelEdges(oversize), VERSION_ID);

        assertThat(result.valid()).isFalse();
        assertThat(result.errors()).hasSize(1);
        assertThat(result.errors().get(0).code()).isEqualTo("GRAPH_TOO_LARGE");
        assertThat(result.errors().get(0).message())
                .contains(String.valueOf(oversize))
                .contains(String.valueOf(WorkflowValidationService.MAX_CONNECTIONS));
        assertThat(result.warnings()).isEmpty();
    }

    @Test
    void oversizedNodesAndConnectionsProduceTwoGraphTooLargeIssues() {
        ValidationResult result = service.validate(chain(
                WorkflowValidationService.MAX_NODES + 1,
                WorkflowValidationService.MAX_CONNECTIONS + 1), VERSION_ID);

        assertThat(codes(result.errors())).hasSize(2).containsOnly("GRAPH_TOO_LARGE");
    }

    // ------------------------------------------------------------------
    // Read-only: sem mutação do DTO e sem repositório
    // ------------------------------------------------------------------

    @Test
    void validateDoesNotMutateTheInputDto() throws Exception {
        WorkflowVersionGraphDataDTO graph = chain(20, 5);
        ObjectMapper objectMapper = new ObjectMapper();
        String before = objectMapper.writeValueAsString(graph);

        service.validate(graph, VERSION_ID);

        assertThat(objectMapper.writeValueAsString(graph)).isEqualTo(before);
    }

    @Test
    void validationServiceHasNoRepositoryOrPersistenceDependencies() {
        // instanciado diretamente no construtor sem argumentos da classe
        assertThat(new WorkflowValidationService()).isNotNull();
        assertThat(WorkflowValidationService.class.getDeclaredConstructors())
                .allSatisfy(constructor -> assertThat(constructor.getParameterCount()).isZero());
        for (Field field : WorkflowValidationService.class.getDeclaredFields()) {
            assertThat(field.getType().getName())
                    .doesNotEndWith("Repository")
                    .doesNotContain("Repository", "EntityManager", "JdbcTemplate");
        }
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private static WorkflowVersionGraphDataDTO graph(List<NodeDTO> nodes, List<ConnectionDTO> connections) {
        return new WorkflowVersionGraphDataDTO(VERSION_ID, nodes, connections);
    }

    private static NodeDTO trigger(UUID id, String key) {
        return new NodeDTO(id, key, "manualTrigger", 0, 0, Map.of());
    }

    private static NodeDTO http(UUID id, String key) {
        return new NodeDTO(id, key, "httpRequest", 0, 0,
                Map.of("httpMethod", "POST", "url", "https://example.test"));
    }

    private static ConnectionDTO connection(UUID id, UUID source, UUID target) {
        return new ConnectionDTO(id, VERSION_ID, source, target, null, null, null);
    }

    /** Cadeia: trigger -> n1 -> n2 -> ... com {@code extraConnections} arestas extras do trigger até nós da cadeia. */
    private static WorkflowVersionGraphDataDTO chain(int nodeCount, int extraConnections) {
        List<NodeDTO> nodes = new ArrayList<>(nodeCount);
        List<UUID> ids = new ArrayList<>(nodeCount);
        for (int i = 0; i < nodeCount; i++) {
            UUID id = UUID.randomUUID();
            ids.add(id);
            nodes.add(i == 0 ? trigger(id, "n" + i) : http(id, "n" + i));
        }
        List<ConnectionDTO> connections = new ArrayList<>();
        // cadeia principal
        for (int i = 0; i < nodeCount - 1; i++) {
            connections.add(connection(UUID.randomUUID(), ids.get(i), ids.get(i + 1)));
        }
        // arestas extras do trigger para nós da cadeia (sem criar ciclos: tudo "pra frente")
        for (int i = 0; i < extraConnections; i++) {
            UUID target = ids.get(1 + (i % Math.max(1, nodeCount - 1)));
            connections.add(connection(UUID.randomUUID(), ids.get(0), target));
        }
        return graph(nodes, connections);
    }

    /** Dois nós (trigger -> http) com N conexões paralelas t -> h (sem ciclos). */
    private static WorkflowVersionGraphDataDTO parallelEdges(int connectionCount) {
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        List<ConnectionDTO> connections = new ArrayList<>(connectionCount);
        for (int i = 0; i < connectionCount; i++) {
            connections.add(connection(UUID.randomUUID(), t, h));
        }
        return graph(List.of(trigger(t, "t"), http(h, "h")), connections);
    }

    private static List<String> codes(List<ValidationIssue> issues) {
        return issues.stream().map(ValidationIssue::code).toList();
    }
}
