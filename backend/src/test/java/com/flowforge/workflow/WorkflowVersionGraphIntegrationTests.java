package com.flowforge.workflow;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Persistência do grafo do editor visual em
 * {@code /api/workflows/{workflowId}/versions/{versionId}/graph}
 * (Bearer JWT real + PostgreSQL real).
 *
 * <p>Cobre o contrato HTTP completo de leitura/escrita (200/400/401/404/409), o
 * round-trip nó+conexão com ids preservados (conexões referenciam nós por UUID
 * puro), a substituição completa do grafo no save, os caminhos de erro de
 * validação (payload inválido → 400; versão que saiu de DRAFT → 409) e a cadeia
 * de ownership anti-enumeração.
 *
 * <p>Emails únicos (UUID) por teste — mesmo padrão de
 * {@code WorkflowVersionIntegrationTests}, sem depender de rollback.
 */
@SpringBootTest
@AutoConfigureMockMvc
class WorkflowVersionGraphIntegrationTests {

    private static final String STRONG_PASSWORD = "Str0ngPassw0rd";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    // ------------------------------------------------------------------
    // GET — leitura
    // ------------------------------------------------------------------

    @Test
    void getGraphOfFreshDraftReturnsEmptyGraph() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Grafo vazio");
        UUID versionId = createVersion(token, workflowId);

        mockMvc.perform(get(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workflowVersionId").value(versionId.toString()))
                .andExpect(jsonPath("$.nodes.length()").value(0))
                .andExpect(jsonPath("$.connections.length()").value(0));
    }

    @Test
    void getGraphOfUnknownVersionReturns404() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Sem versão alvo");

        mockMvc.perform(get(graphUrl(workflowId, UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Resource not found"));
    }

    // ------------------------------------------------------------------
    // POST — escrita e round-trip
    // ------------------------------------------------------------------

    @Test
    void postGraphPersistsNodesAndConnectionsAndRoundTripsThroughGet() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Grafo round-trip");
        UUID versionId = createVersion(token, workflowId);
        UUID startId = UUID.randomUUID();
        UUID httpId = UUID.randomUUID();

        JsonNode saved = saveGraph(token, workflowId, versionId,
                List.of(nodeBody(startId, "start", "trigger.manual"),
                        nodeBody(httpId, "http", "action.http")),
                List.of(connectionBody(startId, httpId)));

        // a resposta já é o estado persistido; sem depender da ordem do SELECT
        assertThat(saved.get("workflowVersionId").asText()).isEqualTo(versionId.toString());
        assertThat(nodeIdsOf(saved)).containsExactlyInAnyOrder(
                startId.toString(), httpId.toString());
        assertThat(saved.get("connections")).hasSize(1);
        assertThat(saved.get("connections").get(0).get("sourceNodeId").asText())
                .isEqualTo(startId.toString());
        assertThat(saved.get("connections").get(0).get("targetNodeId").asText())
                .isEqualTo(httpId.toString());
        assertThat(saved.get("nodes").get(0).get("config").get("url").asText())
                .isEqualTo("https://example.test");

        // round-trip por GET: o grafo gravado é o que o editor volta a ler
        mockMvc.perform(get(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workflowVersionId").value(versionId.toString()))
                .andExpect(jsonPath("$.nodes.length()").value(2))
                .andExpect(jsonPath("$.connections.length()").value(1));

        // e está no banco (não é só o corpo da resposta)
        assertThat(countNodes(versionId)).isEqualTo(2);
        assertThat(countConnections(versionId)).isEqualTo(1);
    }

    @Test
    void postGraphReplacesPreviousGraphEntirely() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Substituição total");
        UUID versionId = createVersion(token, workflowId);
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();

        saveGraph(token, workflowId, versionId,
                List.of(nodeBody(first, "keep", "trigger.manual"),
                        nodeBody(second, "drop", "action.http")),
                List.of(connectionBody(first, second)));

        // segunda gravação com um grafo menor: nada da primeira pode sobrar
        saveGraph(token, workflowId, versionId,
                List.of(nodeBody(first, "keep", "trigger.manual")),
                List.of());

        mockMvc.perform(get(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nodes.length()").value(1))
                .andExpect(jsonPath("$.nodes[0].nodeKey").value("keep"))
                .andExpect(jsonPath("$.connections.length()").value(0));

        assertThat(countNodes(versionId)).isEqualTo(1);
        assertThat(countConnections(versionId)).isZero();
    }

    @Test
    void postGraphPreservesClientSuppliedIdsSoConnectionsStillResolve() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Ids preservados");
        UUID versionId = createVersion(token, workflowId);
        UUID fromId = UUID.randomUUID();
        UUID toId = UUID.randomUUID();
        UUID connectionId = UUID.randomUUID();

        // re-save com os MESMOS ids: o replace não pode violar PK nem trocar os UUIDs
        // (as conexões referenciam nós por UUID puro — id novo quebraria o grafo)
        for (int attempt = 0; attempt < 2; attempt++) {
            JsonNode saved = saveGraph(token, workflowId, versionId,
                    List.of(nodeBody(fromId, "from", "trigger.manual"),
                            nodeBody(toId, "to", "action.http")),
                    List.of(connectionBody(connectionId, fromId, toId)));

            assertThat(nodeIdsOf(saved)).containsExactlyInAnyOrder(
                    fromId.toString(), toId.toString());
            assertThat(saved.get("connections").get(0).get("id").asText())
                    .isEqualTo(connectionId.toString());
        }

        assertThat(countNodes(versionId)).isEqualTo(2);
        assertThat(countConnections(versionId)).isEqualTo(1);
    }

    // ------------------------------------------------------------------
    // POST — erros de validação (400) e conflito de estado (409)
    // ------------------------------------------------------------------

    @Test
    void postGraphOnPublishedVersionReturns409() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Versão publicada");
        UUID versionId = createVersion(token, workflowId);
        publishVersion(token, workflowId, versionId);

        // ACTIVE é histórico congelado: conflito de ESTADO (409), não erro do payload
        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(versionId, List.of(), List.of())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("Workflow version is not editable"));

        // e nada foi gravado por cima do histórico
        assertThat(countNodes(versionId)).isZero();
        assertThat(countConnections(versionId)).isZero();
    }

    @Test
    void postGraphWithMismatchedVersionIdReturns400() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Versão divergente");
        UUID versionId = createVersion(token, workflowId);

        // body apontando para outra versão: 400, sem tocar no grafo alvo
        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(UUID.randomUUID(), List.of(), List.of())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message")
                        .value("workflowVersionId in graph data does not match the requested version"));
    }

    @Test
    void postGraphWithInvalidDataReturns400() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Grafo inválido");
        UUID versionId = createVersion(token, workflowId);

        // chaves duplicadas: rejeitado na validação (400), sem estourar 500 no banco
        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(versionId,
                                List.of(nodeBody(UUID.randomUUID(), "dup", "trigger.manual"),
                                        nodeBody(UUID.randomUUID(), "dup", "trigger.manual")),
                                List.of())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Duplicate node keys found in graph data"));
    }

    @Test
    void postGraphWithBlankNodeKeyReturns400() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Chave em branco");
        UUID versionId = createVersion(token, workflowId);

        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(versionId,
                                List.of(nodeBody(UUID.randomUUID(), "   ", "trigger.manual")),
                                List.of())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(
                        "Node key must be present and at most 100 characters"));
    }

    // ------------------------------------------------------------------
    // Auth / ownership
    // ------------------------------------------------------------------

    @Test
    void getAndPostGraphRequireBearer() throws Exception {
        UUID workflowId = UUID.randomUUID();
        UUID versionId = UUID.randomUUID();

        mockMvc.perform(get(graphUrl(workflowId, versionId)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getGraphOfForeignWorkflowReturnsTheSame404AsUnknownWorkflow() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail());
        String tokenB = registerAndLogin(uniqueEmail());
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID foreignVersion = createVersion(tokenA, foreignWorkflow);

        MvcResult onForeign = mockMvc.perform(
                        get(graphUrl(foreignWorkflow, foreignVersion))
                                .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult onUnknown = mockMvc.perform(
                        get(graphUrl(UUID.randomUUID(), UUID.randomUUID()))
                                .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        // anti-enumeração: id alheio e id inexistente produzem o MESMO corpo
        assertThat(bodyOf(onForeign)).isEqualTo(bodyOf(onUnknown));
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private String uniqueEmail() {
        return "graph-" + UUID.randomUUID() + "@flowforge.test";
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static String graphUrl(UUID workflowId, UUID versionId) {
        return "/api/workflows/" + workflowId + "/versions/" + versionId + "/graph";
    }

    private String registerAndLogin(String email) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "displayName", "Editor de grafo",
                                "password", STRONG_PASSWORD))))
                .andExpect(status().isCreated());
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", STRONG_PASSWORD))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(login.getResponse().getContentAsString()).get("token").asText();
    }

    private UUID createWorkflow(String token, String name) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", name))))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(
                objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText());
    }

    private UUID createVersion(String token, UUID workflowId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/workflows/" + workflowId + "/versions")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(
                objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText());
    }

    /** DRAFT → ACTIVE: congela o grafo da versão para os testes de 409. */
    private void publishVersion(String token, UUID workflowId, UUID versionId) throws Exception {
        mockMvc.perform(post("/api/workflows/" + workflowId + "/versions/" + versionId + "/publish")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk());
    }

    private JsonNode saveGraph(String token, UUID workflowId, UUID versionId,
            List<Map<String, Object>> nodes, List<Map<String, Object>> connections) throws Exception {
        MvcResult result = mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(versionId, nodes, connections)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private String graphBody(UUID versionId, List<Map<String, Object>> nodes,
            List<Map<String, Object>> connections) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("workflowVersionId", versionId.toString());
        body.put("nodes", nodes);
        body.put("connections", connections);
        return objectMapper.writeValueAsString(body);
    }

    private static Map<String, Object> nodeBody(UUID id, String key, String type) {
        Map<String, Object> node = new LinkedHashMap<>();
        node.put("id", id.toString());
        node.put("nodeKey", key);
        node.put("nodeType", type);
        node.put("positionX", 120);
        node.put("positionY", 80);
        node.put("config", Map.of("url", "https://example.test"));
        return node;
    }

    private static Map<String, Object> connectionBody(UUID source, UUID target) {
        return connectionBody(UUID.randomUUID(), source, target);
    }

    private static Map<String, Object> connectionBody(UUID id, UUID source, UUID target) {
        Map<String, Object> connection = new LinkedHashMap<>();
        connection.put("id", id.toString());
        connection.put("sourceNodeId", source.toString());
        connection.put("targetNodeId", target.toString());
        return connection;
    }

    /** Ids dos nós de um payload de grafo, sem depender da ordem do SELECT. */
    private static List<String> nodeIdsOf(JsonNode graph) {
        List<String> ids = new ArrayList<>();
        for (JsonNode node : graph.get("nodes")) {
            ids.add(node.get("id").asText());
        }
        return ids;
    }

    private long countNodes(UUID versionId) {
        Long count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM nodes WHERE workflow_version_id = ?", Long.class, versionId);
        return count == null ? 0 : count;
    }

    private long countConnections(UUID versionId) {
        Long count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM connections WHERE workflow_version_id = ?", Long.class, versionId);
        return count == null ? 0 : count;
    }

    private static byte[] bodyOf(MvcResult result) {
        return result.getResponse().getContentAsByteArray();
    }
}
