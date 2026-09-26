package com.flowforge.workflow;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * IDOR em /api/workflows: um UUID de id conhecido <b>não</b> é autorização.
 *
 * <p>Usuário B que conhece o id do workflow de A recebe exatamente a mesma
 * resposta de um id aleatório (anti-enumeração) em GET/PUT/DELETE, e nada do
 * que B tenta altera ou apaga o recurso de A. A listagem é estritamente por
 * usuário — sem vazamento de ids entre contas.
 *
 * <p>Emails únicos (UUID) por teste, mesmo padrão dos testes de auth.
 */
@SpringBootTest
@AutoConfigureMockMvc
class WorkflowOwnershipTests {

    private static final String STRONG_PASSWORD = "Str0ngPassw0rd";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void getOfForeignWorkflowIsIndistinguishableFromRandomId() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignId = createWorkflow(tokenA, "Segredo de A", "não pode vazar");

        MvcResult byForeignId = mockMvc.perform(get("/api/workflows/" + foreignId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult byRandomId = mockMvc.perform(get("/api/workflows/" + UUID.randomUUID())
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        // anti-enumeração: mesmo status e MESMO corpo — não dá para saber que o id existe
        assertThat(byForeignId.getResponse().getStatus())
                .isEqualTo(byRandomId.getResponse().getStatus())
                .isEqualTo(404);
        assertThat(byForeignId.getResponse().getContentAsString())
                .isEqualTo(byRandomId.getResponse().getContentAsString());
        assertThat(byForeignId.getResponse().getContentAsString())
                .doesNotContain(foreignId.toString(), "Segredo de A");
    }

    @Test
    void foreignUpdateAndDeleteReturn404AndLeaveWorkflowIntact() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignId = createWorkflow(tokenA, "Segredo de A", "descrição original");

        // body válido: o 404 precisa vir do ownership, não da validação (@Valid roda antes)
        mockMvc.perform(put("/api/workflows/" + foreignId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Takeover\",\"description\":\"adversário\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(delete("/api/workflows/" + foreignId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        // X continua existindo para A, com os dados originais
        mockMvc.perform(get("/api/workflows/" + foreignId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(foreignId.toString()))
                .andExpect(jsonPath("$.name").value("Segredo de A"))
                .andExpect(jsonPath("$.description").value("descrição original"))
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    @Test
    void listsAreScopedToEachAuthenticatedUserWithoutLeakingIds() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");

        UUID a1 = createWorkflow(tokenA, "Fluxo A1", null);
        UUID a2 = createWorkflow(tokenA, "Fluxo A2", null);
        UUID b1 = createWorkflow(tokenB, "Fluxo B1", null);

        JsonNode listA = listWorkflows(tokenA);
        JsonNode listB = listWorkflows(tokenB);

        List<String> idsA = idsOf(listA.get("content"));
        List<String> idsB = idsOf(listB.get("content"));

        // A vê só A, B vê só B
        assertThat(idsA).containsExactlyInAnyOrder(a1.toString(), a2.toString());
        assertThat(idsB).containsExactly(b1.toString());
        assertThat(idsA).doesNotContain(b1.toString());
        assertThat(idsB).doesNotContain(a1.toString(), a2.toString());

        // contagens batem com o dono (nenhum item alheio contamina o total)
        assertThat(listA.get("totalElements").asLong()).isEqualTo(2);
        assertThat(listB.get("totalElements").asLong()).isEqualTo(1);
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID() + "@flowforge.test";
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

    private JsonNode listWorkflows(String token) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/workflows")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(greaterThan(0))))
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
}
