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
 * Endpoint POST /api/workflows/{workflowId}/versions/{versionId}/validate
 * (Bearer JWT real + PostgreSQL real).
 *
 * <p>Cobre o contrato HTTP de validação: 200 + {@code ValidationResult} para
 * payloads válidos E semanticamente inválidos (issues, nunca 400), 401 sem
 * Bearer, 404 anti-enumeração para não-proprietário, 200 nos TRÊS status
 * (DRAFT/ACTIVE/ARCHIVED — regra aprovada: nenhum check de status), o fail-fast
 * {@code GRAPH_TOO_LARGE} (issue no validate; 400 no save) e a garantia de não
 * mutação: a validação não altera status nem graphData persistidos.
 *
 * <p>Emails únicos (UUID) por teste — mesmo padrão de
 * {@code WorkflowVersionGraphIntegrationTests}, sem depender de rollback.
 */
@SpringBootTest
@AutoConfigureMockMvc
class WorkflowValidationIntegrationTests {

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
    // Contrato de sucesso: 200 + estrutura ValidationResult
    // ------------------------------------------------------------------

    @Test
    void validateReturns200WithValidationResultForValidGraph() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Valida OK");
        UUID versionId = createVersion(token, workflowId);
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        String body = graphBody(versionId,
                List.of(nodeBody(t, "start", "manualTrigger", Map.of()),
                        nodeBody(h, "http", "httpRequest",
                                Map.of("httpMethod", "POST", "url", "https://example.test"))),
                List.of(connectionBody(t, h)));

        mockMvc.perform(post(validateUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.errors.length()").value(0))
                .andExpect(jsonPath("$.warnings.length()").value(0))
                .andExpect(jsonPath("$.versionId").value(versionId.toString()))
                .andExpect(jsonPath("$.validatedAt").exists());
    }

    @Test
    void validateReturns200WithIssuesForSemanticallyInvalidGraph() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Valida com erros");
        UUID versionId = createVersion(token, workflowId);
        UUID n = UUID.randomUUID();
        String body = graphBody(versionId,
                List.of(nodeBody(n, "estranho", "tipoInexistente", Map.of())),
                List.of());

        // payload bem-formado porém inválido: 200 com issues — NUNCA 400
        MvcResult result = mockMvc.perform(post(validateUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false))
                .andExpect(jsonPath("$.errors[0].code").value("INVALID_NODE_TYPE"))
                .andExpect(jsonPath("$.errors[0].severity").value("ERROR"))
                .andExpect(jsonPath("$.errors[0].nodeId").value(n.toString()))
                .andReturn();

        JsonNode payload = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(payload.get("errors").get(0).get("message").asText()).contains("tipoInexistente");
        assertThat(payload.get("validatedAt").asText()).isNotBlank();
    }

    // ------------------------------------------------------------------
    // GRAPH_TOO_LARGE: contrato consistente entre /validate (200 + issue)
    // e /graph (400 com o mesmo código estável)
    // ------------------------------------------------------------------

    @Test
    void validateWithTooManyNodesReturns200WithGraphTooLargeIssue() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Valida gigante");
        UUID versionId = createVersion(token, workflowId);
        String body = graphBody(versionId, manyNodes(WorkflowValidationService.MAX_NODES + 1), List.of());

        mockMvc.perform(post(validateUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false))
                .andExpect(jsonPath("$.errors[0].code").value("GRAPH_TOO_LARGE"))
                .andExpect(jsonPath("$.errors[0].severity").value("ERROR"))
                .andExpect(jsonPath("$.errors[0].message")
                        .value("Graph has " + (WorkflowValidationService.MAX_NODES + 1)
                                + " nodes but the maximum allowed is " + WorkflowValidationService.MAX_NODES));
    }

    @Test
    void validateWithTooManyConnectionsReturns200WithGraphTooLargeIssue() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Valida conexões gigantes");
        UUID versionId = createVersion(token, workflowId);
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        // nodes dentro do limite (2 << MAX_NODES): só o RAMO de conexões do
        // fail-fast emite a issue — espelho HTTP do teste de nós acima
        String body = graphBody(versionId,
                List.of(nodeBody(t, "start", "manualTrigger", Map.of()),
                        nodeBody(h, "http", "httpRequest",
                                Map.of("httpMethod", "POST", "url", "https://example.test"))),
                manyConnections(t, h, WorkflowValidationService.MAX_CONNECTIONS + 1));

        mockMvc.perform(post(validateUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false))
                // fail-fast: única issue é o tamanho (nenhuma análise de grafo rodou)
                .andExpect(jsonPath("$.errors.length()").value(1))
                .andExpect(jsonPath("$.errors[0].code").value("GRAPH_TOO_LARGE"))
                .andExpect(jsonPath("$.errors[0].severity").value("ERROR"))
                // mensagem distingue MAX_CONNECTIONS (5000) de MAX_NODES (1000)
                .andExpect(jsonPath("$.errors[0].message")
                        .value("Graph has " + (WorkflowValidationService.MAX_CONNECTIONS + 1)
                                + " connections but the maximum allowed is " + WorkflowValidationService.MAX_CONNECTIONS));
    }

    @Test
    void postGraphWithTooManyNodesReturns400WithSameGraphTooLargeCode() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Salva gigante");
        UUID versionId = createVersion(token, workflowId);

        // grafo VÁLIDO persistido ANTES do oversized: a versão fica com 2 nós de
        // referência, então countNodes == 2 só passa se a validação do payload
        // gigante roda ANTES dos DELETEs (validação → mutação). Com a versão
        // vazia, um count == 0 passaria mesmo com a validação vindo depois.
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();
        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(versionId,
                                List.of(nodeBody(t, "start", "manualTrigger", Map.of()),
                                        nodeBody(h, "http", "httpRequest",
                                                Map.of("httpMethod", "POST", "url", "https://example.test"))),
                                List.of(connectionBody(t, h)))))
                .andExpect(status().isOk());
        String graphBefore = getGraph(token, workflowId, versionId);
        assertThat(countNodes(versionId)).isEqualTo(2);

        String body = graphBody(versionId, manyNodes(WorkflowValidationService.MAX_NODES + 1), List.of());

        // contrato coerente com o /validate: a gravação não persiste o que a
        // validação declara ERROR GRAPH_TOO_LARGE
        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message")
                        .value("GRAPH_TOO_LARGE: graph has " + (WorkflowValidationService.MAX_NODES + 1)
                                + " nodes but the maximum allowed is " + WorkflowValidationService.MAX_NODES));

        // e nada do oversized foi persistido: os 2 nós válidos e o graphData
        // salvos antes permanecem intactos (nem delete, nem replace parcial)
        assertThat(countNodes(versionId)).isEqualTo(2);
        assertThat(getGraph(token, workflowId, versionId)).isEqualTo(graphBefore);
    }

    @Test
    void postGraphWithTooManyConnectionsReturns400WithGraphTooLargeForConnections() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Salva conexões demais");
        UUID versionId = createVersion(token, workflowId);
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();

        // nodes dentro do limite (2 << MAX_NODES): o ÚNICO gatilho de rejeição
        // é o ramo de conexões de validateGraphData (WorkflowVersionService)
        String body = graphBody(versionId,
                List.of(nodeBody(t, "start", "manualTrigger", Map.of()),
                        nodeBody(h, "http", "httpRequest",
                                Map.of("httpMethod", "POST", "url", "https://example.test"))),
                manyConnections(t, h, WorkflowValidationService.MAX_CONNECTIONS + 1));

        // mensagem exata do save (prefixo estável GRAPH_TOO_LARGE): distingue
        // MAX_CONNECTIONS (5000) de MAX_NODES (1000) — se o ramo usasse o limite
        // errado, "maximum allowed is 1000" quebraria este assert
        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message")
                        .value("GRAPH_TOO_LARGE: graph has " + (WorkflowValidationService.MAX_CONNECTIONS + 1)
                                + " connections but the maximum allowed is " + WorkflowValidationService.MAX_CONNECTIONS));
    }

    // ------------------------------------------------------------------
    // Status: DRAFT, ACTIVE e ARCHIVED validam (200) — sem check de status
    // ------------------------------------------------------------------

    @Test
    void validateIsAllowedOnDraftActiveAndArchivedVersions() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Três status");

        // DRAFT
        UUID draft = createVersion(token, workflowId);
        mockMvc.perform(post(validateUrl(workflowId, draft))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(draft,
                                List.of(nodeBody(UUID.randomUUID(), "n", "manualTrigger", Map.of())), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true));

        // ACTIVE (via publicação real)
        UUID active = createVersion(token, workflowId);
        publishVersion(token, workflowId, active);
        mockMvc.perform(post(validateUrl(workflowId, active))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(active,
                                List.of(nodeBody(UUID.randomUUID(), "n", "manualTrigger", Map.of())), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true));

        // ARCHIVED (sem transição na API: status direto no banco, como faria o produto futuramente)
        UUID archived = createVersion(token, workflowId);
        jdbcTemplate.update("UPDATE workflow_versions SET status = 'ARCHIVED' WHERE id = ?", archived);
        mockMvc.perform(post(validateUrl(workflowId, archived))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(archived,
                                List.of(nodeBody(UUID.randomUUID(), "n", "manualTrigger", Map.of())), List.of())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true));

        // nada disso publicou/mudou o DRAFT original
        mockMvc.perform(get(versionUrl(workflowId, draft))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    // ------------------------------------------------------------------
    // Auth / ownership (anti-enumeração, mesmo padrão do projeto)
    // ------------------------------------------------------------------

    @Test
    void validateRequiresBearer() throws Exception {
        mockMvc.perform(post(validateUrl(UUID.randomUUID(), UUID.randomUUID()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void validateOnForeignWorkflowIsIndistinguishableFromRandomIds() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail());
        String tokenB = registerAndLogin(uniqueEmail());
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID foreignVersion = createVersion(tokenA, foreignWorkflow);
        String body = "{}";

        MvcResult onForeign = mockMvc.perform(post(validateUrl(foreignWorkflow, foreignVersion))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult onRandom = mockMvc.perform(post(validateUrl(UUID.randomUUID(), UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isNotFound())
                .andReturn();

        // anti-enumeração: id alheio e id inexistente produzem o MESMO corpo
        assertThat(onForeign.getResponse().getContentAsByteArray())
                .isEqualTo(onRandom.getResponse().getContentAsByteArray());
        assertThat(onForeign.getResponse().getContentAsString())
                .doesNotContain(foreignVersion.toString(), foreignWorkflow.toString());
    }

    // ------------------------------------------------------------------
    // Não mutação: validar não altera status nem graphData persistidos
    // ------------------------------------------------------------------

    @Test
    void validateDoesNotMutateThePersistedVersion() throws Exception {
        String token = registerAndLogin(uniqueEmail());
        UUID workflowId = createWorkflow(token, "Sem mutação");
        UUID versionId = createVersion(token, workflowId);
        UUID t = UUID.randomUUID();
        UUID h = UUID.randomUUID();

        // estado persistido de referência
        mockMvc.perform(post(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(graphBody(versionId,
                                List.of(nodeBody(t, "start", "manualTrigger", Map.of()),
                                        nodeBody(h, "http", "httpRequest",
                                                Map.of("httpMethod", "POST", "url", "https://example.test"))),
                                List.of(connectionBody(t, h)))))
                .andExpect(status().isOk());
        String graphBefore = getGraph(token, workflowId, versionId);
        JsonNode versionBefore = getVersion(token, workflowId, versionId);

        // valida um payload DIFERENTE (e inválido) — só leitura
        String foreignBody = graphBody(versionId,
                List.of(nodeBody(UUID.randomUUID(), "outro", "tipoInexistente", Map.of())),
                List.of());
        mockMvc.perform(post(validateUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(foreignBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false));

        // o grafo persistido e os metadados da versão permanecem idênticos
        assertThat(getGraph(token, workflowId, versionId)).isEqualTo(graphBefore);
        JsonNode versionAfter = getVersion(token, workflowId, versionId);
        assertThat(versionAfter.get("status").asText()).isEqualTo(versionBefore.get("status").asText());
        assertThat(versionAfter.get("versionNumber").asInt())
                .isEqualTo(versionBefore.get("versionNumber").asInt());
        assertThat(versionAfter.get("id").asText()).isEqualTo(versionBefore.get("id").asText());
        assertThat(countNodes(versionId)).isEqualTo(2);
        assertThat(jdbcTemplate.queryForObject(
                "SELECT status FROM workflow_versions WHERE id = ?", String.class, versionId))
                .isEqualTo("DRAFT");
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private String uniqueEmail() {
        return "validate-" + UUID.randomUUID() + "@flowforge.test";
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static String validateUrl(UUID workflowId, UUID versionId) {
        return "/api/workflows/" + workflowId + "/versions/" + versionId + "/validate";
    }

    private static String graphUrl(UUID workflowId, UUID versionId) {
        return "/api/workflows/" + workflowId + "/versions/" + versionId + "/graph";
    }

    private static String versionUrl(UUID workflowId, UUID versionId) {
        return "/api/workflows/" + workflowId + "/versions/" + versionId;
    }

    private String registerAndLogin(String email) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "displayName", "Validador",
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

    private void publishVersion(String token, UUID workflowId, UUID versionId) throws Exception {
        mockMvc.perform(post("/api/workflows/" + workflowId + "/versions/" + versionId + "/publish")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk());
    }

    private String getGraph(String token, UUID workflowId, UUID versionId) throws Exception {
        MvcResult result = mockMvc.perform(get(graphUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getContentAsString();
    }

    private JsonNode getVersion(String token, UUID workflowId, UUID versionId) throws Exception {
        MvcResult result = mockMvc.perform(get(versionUrl(workflowId, versionId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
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

    private static Map<String, Object> nodeBody(UUID id, String key, String type,
            Map<String, Object> config) {
        Map<String, Object> node = new LinkedHashMap<>();
        node.put("id", id.toString());
        node.put("nodeKey", key);
        node.put("nodeType", type);
        node.put("positionX", 120);
        node.put("positionY", 80);
        node.put("config", config);
        return node;
    }

    private static Map<String, Object> connectionBody(UUID source, UUID target) {
        Map<String, Object> connection = new LinkedHashMap<>();
        connection.put("id", UUID.randomUUID().toString());
        connection.put("sourceNodeId", source.toString());
        connection.put("targetNodeId", target.toString());
        return connection;
    }

    private static List<Map<String, Object>> manyNodes(int count) {
        List<Map<String, Object>> nodes = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            nodes.add(nodeBody(UUID.randomUUID(), "n" + i, "manualTrigger", Map.of()));
        }
        return nodes;
    }

    /** {@code count} conexões paralelas source → target com ids únicos (sem self-loop). */
    private static List<Map<String, Object>> manyConnections(UUID source, UUID target, int count) {
        List<Map<String, Object>> connections = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            connections.add(connectionBody(source, target));
        }
        return connections;
    }

    private long countNodes(UUID versionId) {
        Long count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM nodes WHERE workflow_version_id = ?", Long.class, versionId);
        return count == null ? 0 : count;
    }
}
