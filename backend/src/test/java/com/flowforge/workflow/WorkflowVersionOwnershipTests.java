package com.flowforge.workflow;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
 * IDOR em /api/workflows/{id}/versions: um UUID de id conhecido (do workflow
 * ou da versão) <b>não</b> é autorização.
 *
 * <p>B que conhece os ids de A recebe exatamente a mesma resposta de um caminho
 * aleatório (anti-enumeração) em GET/PUBLISH/CRIAÇÃO/LISTAGEM, e nada do que B
 * tenta altera ou publica o histórico de A — que continua legível e DRAFT.
 *
 * <p>Emails únicos (UUID) por teste, mesmo padrão de
 * {@code WorkflowOwnershipTests}.
 */
@SpringBootTest
@AutoConfigureMockMvc
class WorkflowVersionOwnershipTests {

    private static final String STRONG_PASSWORD = "Str0ngPassw0rd";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void getVersionOfForeignWorkflowIsIndistinguishableFromRandomId() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID foreignVersion = createVersion(tokenA, foreignWorkflow);

        MvcResult byIds = mockMvc.perform(get(url(foreignWorkflow, foreignVersion))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult byRandomIds = mockMvc.perform(get(url(UUID.randomUUID(), UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        // anti-enumeração: mesmo status e MESMO corpo — não dá para saber que os ids existem
        assertThat(byIds.getResponse().getStatus())
                .isEqualTo(byRandomIds.getResponse().getStatus())
                .isEqualTo(404);
        assertThat(byIds.getResponse().getContentAsByteArray())
                .isEqualTo(byRandomIds.getResponse().getContentAsByteArray());
        assertThat(byIds.getResponse().getContentAsString())
                .doesNotContain(foreignVersion.toString(), foreignWorkflow.toString());
    }

    @Test
    void versionServedUnderAForeignWorkflowIdReturns404() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID foreignVersion = createVersion(tokenA, foreignWorkflow);

        // versão REAL de A forçada dentro do fluxo do B → 404, mesmo caminho do aleatório
        MvcResult forcedIntoB = mockMvc.perform(get(url(UUID.randomUUID(), foreignVersion))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult byRandomIds = mockMvc.perform(get(url(UUID.randomUUID(), UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        assertThat(forcedIntoB.getResponse().getContentAsByteArray())
                .isEqualTo(byRandomIds.getResponse().getContentAsByteArray());
    }

    @Test
    void createOnForeignWorkflowReturns404AndCreatesNothing() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        createVersion(tokenA, foreignWorkflow);

        MvcResult onForeign = mockMvc.perform(post(base(foreignWorkflow))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult onRandom = mockMvc.perform(post(base(UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isNotFound())
                .andReturn();

        assertThat(onForeign.getResponse().getContentAsByteArray())
                .isEqualTo(onRandom.getResponse().getContentAsByteArray());

        // A segue com exatamente 1 versão (numerada 1) — nada foi injetado no histórico
        JsonNode listA = list(tokenA, foreignWorkflow);
        assertThat(listA.get("totalElements").asLong()).isEqualTo(1);
        assertThat(listA.get("content").get(0).get("versionNumber").asInt()).isEqualTo(1);
        assertThat(listA.get("content").get(0).get("status").asText()).isEqualTo("DRAFT");
    }

    @Test
    void listForeignWorkflowReturns404AndLeaksNoIds() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID foreignVersion = createVersion(tokenA, foreignWorkflow);

        MvcResult onForeign = mockMvc.perform(get(base(foreignWorkflow))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult onRandom = mockMvc.perform(get(base(UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        assertThat(onForeign.getResponse().getContentAsByteArray())
                .isEqualTo(onRandom.getResponse().getContentAsByteArray());
        assertThat(onForeign.getResponse().getContentAsString())
                .doesNotContain(foreignVersion.toString(), foreignWorkflow.toString());
    }

    @Test
    void publishForeignVersionReturns404AndKeepsItDraft() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID foreignVersion = createVersion(tokenA, foreignWorkflow);

        // caminho completo (ids reais de A) — recusado pela cadeia de ownership
        MvcResult onForeign = mockMvc.perform(post(url(foreignWorkflow, foreignVersion) + "/publish")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        // caminho aleatório → mesma resposta
        MvcResult onRandom = mockMvc.perform(post(url(UUID.randomUUID(), UUID.randomUUID()) + "/publish")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        assertThat(onForeign.getResponse().getContentAsByteArray())
                .isEqualTo(onRandom.getResponse().getContentAsByteArray());

        // e a versão de A NÃO foi publicada pelo B: continua DRAFT
        mockMvc.perform(get(url(foreignWorkflow, foreignVersion))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.versionNumber").value(1));
    }

    @Test
    void ownerResourceRemainsFullyIntactAfterAllForeignAttempts() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono do fluxo");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Outro usuário");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID first = createVersion(tokenA, foreignWorkflow);
        UUID second = createVersion(tokenA, foreignWorkflow);

        // todas as tentativas de B em sequência — nenhuma altera nada
        mockMvc.perform(get(url(foreignWorkflow, first))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound());
        mockMvc.perform(get(base(foreignWorkflow))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound());
        mockMvc.perform(post(base(foreignWorkflow))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(post(url(foreignWorkflow, second) + "/publish")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound());

        // A continua vendo as duas versões DRAFT, na ordem correta
        JsonNode listA = list(tokenA, foreignWorkflow);
        assertThat(listA.get("totalElements").asLong()).isEqualTo(2);
        assertThat(listA.get("content").get(0).get("id").asText()).isEqualTo(second.toString());
        assertThat(listA.get("content").get(1).get("id").asText()).isEqualTo(first.toString());
        for (JsonNode item : listA.get("content")) {
            assertThat(item.get("status").asText()).isEqualTo("DRAFT");
        }

        // publicar é prerrogativa de A
        mockMvc.perform(post(url(foreignWorkflow, first) + "/publish")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.id").value(first.toString()));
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

    private static String base(UUID workflowId) {
        return "/api/workflows/" + workflowId + "/versions";
    }

    private static String url(UUID workflowId, UUID versionId) {
        return base(workflowId) + "/" + versionId;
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
        MvcResult result = mockMvc.perform(post(base(workflowId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(
                objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText());
    }

    private JsonNode list(String token, UUID workflowId) throws Exception {
        MvcResult result = mockMvc.perform(get(base(workflowId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
