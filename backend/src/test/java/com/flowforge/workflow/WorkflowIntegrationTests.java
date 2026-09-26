package com.flowforge.workflow;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * CRUD de /api/workflows ponta a ponta (Bearer JWT real + PostgreSQL real).
 *
 * <p>Cobre contrato HTTP (201/200/204/400/401/404/409), validação do payload,
 * mass assignment, paginação com clamp, ordenação determinística e o DELETE
 * protegido por FK RESTRICT. Emails únicos (UUID) por teste — mesmo padrão de
 * {@code AuthIntegrationTests}/{@code MeCurrentUserIntegrationTests}, sem
 * depender de rollback/transação.
 */
@SpringBootTest
@AutoConfigureMockMvc
class WorkflowIntegrationTests {

    private static final String STRONG_PASSWORD = "Str0ngPassw0rd";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // ------------------------------------------------------------------
    // POST
    // ------------------------------------------------------------------

    @Test
    void postWithValidDataReturns201DraftStatusAndNoUserLeak() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Criador");

        mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "  Meu primeiro fluxo  ",
                                "description", "  Descrição do fluxo  "))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                // name/description normalizados com trim
                .andExpect(jsonPath("$.name").value("Meu primeiro fluxo"))
                .andExpect(jsonPath("$.description").value("Descrição do fluxo"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty())
                // sem dono no payload de resposta (não agrega valor, evita vazamento)
                .andExpect(jsonPath("$.userId").doesNotExist())
                .andExpect(jsonPath("$.owner").doesNotExist())
                .andExpect(jsonPath("$.user").doesNotExist());
    }

    @Test
    void postWithoutTokenReturns401() throws Exception {
        mockMvc.perform(post("/api/workflows")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sem token\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void postWithInvalidTokenReturns401() throws Exception {
        mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer("not.a.valid.token"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Token inválido\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void postWithoutNameReturns400() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Sem nome");

        mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"sem nome\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("name")));
    }

    @Test
    void postWithNameLongerThan200CharsReturns400() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Nome longo");
        String tooLong = "a".repeat(201);

        mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", tooLong))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("name")));
    }

    @Test
    void postWithBlankNameReturns400() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Nome em branco");

        mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("name")));
    }

    @Test
    void postIgnoresClientSuppliedStatusUserIdAndId() throws Exception {
        String email = uniqueEmail();
        String token = registerAndLogin(email, "Dono real");
        UUID forgedId = UUID.randomUUID();
        UUID forgedOwner = UUID.randomUUID();

        MvcResult created = mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sem mass assignment\",\"status\":\"ARCHIVED\","
                                + "\"userId\":\"" + forgedOwner + "\",\"id\":\"" + forgedId + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.userId").doesNotExist())
                .andReturn();

        UUID workflowId = UUID.fromString(
                objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asText());

        // id do body é ignorado: o id vem da aplicação
        assertThat(workflowId).isNotEqualTo(forgedId);

        // dono = usuário autenticado (nunca o userId enviado no body)
        String storedOwner = jdbcTemplate.queryForObject(
                "SELECT user_id::text FROM workflows WHERE id = ?", String.class, workflowId);
        String authenticatedUser = jdbcTemplate.queryForObject(
                "SELECT id::text FROM users WHERE email = ?", String.class, email);
        assertThat(storedOwner).isEqualTo(authenticatedUser);
        assertThat(storedOwner).isNotEqualTo(forgedOwner.toString());

        // e o mesmo token é quem enxerga o recurso criado
        mockMvc.perform(get("/api/workflows/" + workflowId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk());
    }

    // ------------------------------------------------------------------
    // GET list
    // ------------------------------------------------------------------

    @Test
    void listReturns200WithOnlyAuthenticatedUsersWorkflows() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail(), "Usuário A");
        String tokenB = registerAndLogin(uniqueEmail(), "Usuário B");
        UUID a1 = createWorkflow(tokenA, "Fluxo A1", null);
        UUID a2 = createWorkflow(tokenA, "Fluxo A2", "descrição");
        UUID b1 = createWorkflow(tokenB, "Fluxo B1", null);

        MvcResult result = mockMvc.perform(get("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andReturn();

        List<String> ids = idsOf(objectMapper
                .readTree(result.getResponse().getContentAsString()).get("content"));
        assertThat(ids).containsExactlyInAnyOrder(a1.toString(), a2.toString());
        assertThat(ids).doesNotContain(b1.toString());
    }

    @Test
    void listIsOrderedByUpdatedAtDescThenIdAscAsDeterministicTieBreak() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Ordenação");
        UUID first = createWorkflow(token, "Fluxo 1", null);
        UUID second = createWorkflow(token, "Fluxo 2", null);
        UUID newest = createWorkflow(token, "Fluxo 3", null);

        // controla o updated_at: dois empatados + um mais novo (clock da JVM é ms —
        // sem controle o empate seria aleatório e o desempate não seria exercitado)
        Instant tie = Instant.now().minusSeconds(3600);
        setUpdatedAt(first, tie);
        setUpdatedAt(second, tie);
        setUpdatedAt(newest, tie.plusSeconds(60));

        List<String> expected = new ArrayList<>();
        expected.add(newest.toString());
        // empate de updated_at → id ASC (mesma ordem byte-a-byte do UUID que o Postgres usa)
        if (first.toString().compareTo(second.toString()) < 0) {
            expected.add(first.toString());
            expected.add(second.toString());
        } else {
            expected.add(second.toString());
            expected.add(first.toString());
        }

        MvcResult result = mockMvc.perform(get("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(3)))
                .andExpect(jsonPath("$.content[0].id").value(newest.toString()))
                .andReturn();

        List<String> ids = idsOf(objectMapper
                .readTree(result.getResponse().getContentAsString()).get("content"));
        assertThat(ids).containsExactlyElementsOf(expected);
    }

    @Test
    void listPaginatesByRequestedSizeKeepingTotalElements() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Paginação");
        createWorkflow(token, "Página 1", null);
        createWorkflow(token, "Página 2", null);
        createWorkflow(token, "Página 3", null);

        mockMvc.perform(get("/api/workflows")
                        .param("size", "2")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.number").value(0))
                .andExpect(jsonPath("$.size").value(2));

        mockMvc.perform(get("/api/workflows")
                        .param("size", "2")
                        .param("page", "1")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.number").value(1));
    }

    @Test
    void listClampsRequestedPageSizeToMaximumOf100() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Clamp");
        createWorkflow(token, "Único", null);

        mockMvc.perform(get("/api/workflows")
                        .param("size", "1000")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100));
    }

    @Test
    void listWithoutTokenReturns401() throws Exception {
        mockMvc.perform(get("/api/workflows"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    // ------------------------------------------------------------------
    // GET by id
    // ------------------------------------------------------------------

    @Test
    void getOfWorkflowsOwnedByCallerReturns200() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Leitor");
        UUID id = createWorkflow(token, "Meu fluxo", "minha descrição");

        mockMvc.perform(get("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.name").value("Meu fluxo"))
                .andExpect(jsonPath("$.description").value("minha descrição"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.userId").doesNotExist());
    }

    @Test
    void getOfUnknownIdReturns404WithGenericBody() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Leitor");
        UUID unknown = UUID.randomUUID();

        MvcResult result = mockMvc.perform(get("/api/workflows/" + unknown)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Resource not found"))
                .andReturn();

        String body = result.getResponse().getContentAsString();
        assertThat(body).doesNotContain(unknown.toString());
    }

    // ------------------------------------------------------------------
    // PUT
    // ------------------------------------------------------------------

    @Test
    void putReplacesEditableFieldsWithoutTouchingStatusOrCreatedAt() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Editor");
        UUID id = createWorkflow(token, "Nome original", "Descrição original");

        JsonNode before = getWorkflow(token, id);
        String createdAtBefore = before.get("createdAt").toString();

        JsonNode updated = objectMapper.readTree(mockMvc.perform(put("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        // cliente tenta mudar status: o campo não existe no contrato → ignorado
                        .content("{\"name\":\"Nome novo\",\"description\":\"Descrição nova\","
                                + "\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.name").value("Nome novo"))
                .andExpect(jsonPath("$.description").value("Descrição nova"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString());

        // createdAt é imutável; status nunca muda por PUT
        assertThat(updated.get("createdAt").toString()).isEqualTo(createdAtBefore);
        assertThat(updated.get("status").asText()).isEqualTo("DRAFT");

        // persistência confirmada por leitura nova
        JsonNode reloaded = getWorkflow(token, id);
        assertThat(reloaded.get("name").asText()).isEqualTo("Nome novo");
        assertThat(reloaded.get("description").asText()).isEqualTo("Descrição nova");
        assertThat(reloaded.get("status").asText()).isEqualTo("DRAFT");
        assertThat(reloaded.get("createdAt").toString()).isEqualTo(createdAtBefore);
    }

    @Test
    void putWithoutNameReturns400() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Editor");
        UUID id = createWorkflow(token, "Valido", null);

        mockMvc.perform(put("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"sem nome\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("name")));
    }

    // ------------------------------------------------------------------
    // DELETE
    // ------------------------------------------------------------------

    @Test
    void deleteReturns204AndResourceIsGoneAfterwards() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Apagador");
        UUID id = createWorkflow(token, "Descartável", null);

        mockMvc.perform(delete("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        mockMvc.perform(get("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteOfUnknownIdReturns404() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Apagador");

        mockMvc.perform(delete("/api/workflows/" + UUID.randomUUID())
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deleteOfWorkflowWithExecutionsReturns409AndKeepsWorkflow() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Com histórico");
        UUID id = createWorkflow(token, "Fluxo executado", null);
        seedExecution(id);

        MvcResult conflict = mockMvc.perform(delete("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andReturn();

        // 409 com mensagem genérica — sem SQL, sem nome de tabela, sem id
        String message = objectMapper.readTree(conflict.getResponse().getContentAsString())
                .get("message").asText();
        assertThat(message).isNotBlank()
                .doesNotContain(id.toString(), "workflow_versions", "DataIntegrityViolation", "SELECT");

        // recusa não destrói nada: o dono continua vendo o recurso
        mockMvc.perform(get("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk());
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private String uniqueEmail() {
        return "wf-" + UUID.randomUUID() + "@flowforge.test";
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private String registerAndLogin(String email, String displayName) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "displayName", displayName,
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

    private UUID createWorkflow(String token, String name, String description) throws Exception {
        String body = description == null
                ? "{\"name\":" + objectMapper.writeValueAsString(name) + "}"
                : objectMapper.writeValueAsString(Map.of("name", name, "description", description));
        MvcResult result = mockMvc.perform(post("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(
                objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText());
    }

    private JsonNode getWorkflow(String token, UUID id) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/workflows/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private List<String> idsOf(JsonNode content) {
        List<String> ids = new ArrayList<>();
        for (JsonNode node : content) {
            ids.add(node.get("id").asText());
        }
        return ids;
    }

    private void setUpdatedAt(UUID workflowId, Instant instant) {
        jdbcTemplate.update("UPDATE workflows SET updated_at = ? WHERE id = ?",
                Timestamp.from(instant), workflowId);
    }

    /** Histórico mínimo (versão + execução) para acionar a FK RESTRICT do DELETE. */
    private void seedExecution(UUID workflowId) {
        UUID versionId = UUID.randomUUID();
        jdbcTemplate.update(
                "INSERT INTO workflow_versions (id, workflow_id, version_number, status) "
                        + "VALUES (?, ?, 1, 'DRAFT')",
                versionId, workflowId);
        jdbcTemplate.update(
                "INSERT INTO executions (id, workflow_version_id, status) VALUES (?, ?, 'PENDING')",
                UUID.randomUUID(), versionId);
    }
}
