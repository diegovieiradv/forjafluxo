package com.flowforge.workflow;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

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
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Versionamento de /api/workflows/{id}/versions ponta a ponta (Bearer JWT real
 * + PostgreSQL real).
 *
 * <p>Cobre o contrato HTTP (200/201/401/404/409), numeração sequencial
 * independente por workflow, múltiplos DRAFTs convivendo, mass assignment
 * impossível (corpo não é lido), paginação/ordenação fixa
 * {@code versionNumber DESC}, cadeia de ownership anti-enumeração, a única
 * transição {@code DRAFT → ACTIVE} e a ausência de edição/exclusão de versão.
 *
 * <p>Emails únicos (UUID) por teste — mesmo padrão de
 * {@code WorkflowIntegrationTests}/{@code AuthIntegrationTests}, sem depender de
 * rollback/transação.
 */
@SpringBootTest
@AutoConfigureMockMvc
class WorkflowVersionIntegrationTests {

    private static final String STRONG_PASSWORD = "Str0ngPassw0rd";
    private static final String PUBLISHED_MESSAGE = "Workflow version already published";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /** Usado só no teste de concorrência (chamada direta, fora do MockMvc). */
    @Autowired
    private WorkflowVersionService workflowVersionService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    // ------------------------------------------------------------------
    // POST — criação
    // ------------------------------------------------------------------

    @Test
    void postCreatesFirstVersionAsDraftWithServerOwnedFields() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Criador de versões");
        UUID workflowId = createWorkflow(token, "Fluxo versionável");

        mockMvc.perform(post(versionsUrl(workflowId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versionNumber").value(1))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty())
                // sem relação lazy nem dono no payload (não agrega valor, evita vazamento)
                .andExpect(jsonPath("$.workflow").doesNotExist())
                .andExpect(jsonPath("$.workflowId").doesNotExist())
                .andExpect(jsonPath("$.userId").doesNotExist())
                .andExpect(jsonPath("$.owner").doesNotExist());
    }

    @Test
    void postAssignsSequentialNumbersAndKeepsMultipleDraftsCoexisting() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Drafts");
        UUID workflowId = createWorkflow(token, "Vários drafts");

        assertThat(createVersionNumber(token, workflowId)).isEqualTo(1);
        assertThat(createVersionNumber(token, workflowId)).isEqualTo(2);
        assertThat(createVersionNumber(token, workflowId)).isEqualTo(3);

        // regra explícita desta etapa: múltiplos DRAFTs por workflow são permitidos
        // (sem versão única / sem "único ACTIVE") — todos convivem na listagem
        JsonNode list = listVersions(token, versionsUrl(workflowId), Map.of());
        assertThat(list.get("totalElements").asLong()).isEqualTo(3);
        assertThat(versionNumbers(list.get("content"))).containsExactly(3, 2, 1);
        for (JsonNode item : list.get("content")) {
            assertThat(item.get("status").asText()).isEqualTo("DRAFT");
        }
    }

    @Test
    void postNumbersVersionsIndependentlyForEachWorkflow() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Multi-fluxo");
        UUID first = createWorkflow(token, "Fluxo um");
        UUID second = createWorkflow(token, "Fluxo dois");

        assertThat(createVersionNumber(token, first)).isEqualTo(1);
        assertThat(createVersionNumber(token, first)).isEqualTo(2);
        assertThat(createVersionNumber(token, second)).isEqualTo(1);
    }

    @Test
    void postWithoutTokenReturns401() throws Exception {
        mockMvc.perform(post(versionsUrl(UUID.randomUUID()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void postToUnknownWorkflowAndToForeignWorkflowReturnTheSame404() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Intruso");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        UUID unknownWorkflow = UUID.randomUUID();

        MvcResult onForeign = mockMvc.perform(post(versionsUrl(foreignWorkflow))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult onUnknown = mockMvc.perform(post(versionsUrl(unknownWorkflow))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        // anti-enumeração: id alheio e id inexistente produzem o MESMO corpo
        assertThat(bodyOf(onForeign)).isEqualTo(bodyOf(onUnknown));

        // id inexistente também é 404 para o próprio usuário autenticado
        mockMvc.perform(post(versionsUrl(UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenA)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Resource not found"));

        // nada foi criado nos dois workflows
        assertThat(countVersions(foreignWorkflow)).isZero();
    }

    @Test
    void postIgnoresClientSuppliedVersionFieldsEntirely() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Mass assignment");
        UUID workflowId = createWorkflow(token, "Fluxo alvo");
        UUID forgedId = UUID.randomUUID();

        JsonNode created = postVersion(token, workflowId,
                "{\"versionNumber\":999,\"status\":\"ACTIVE\",\"id\":\"" + forgedId + "\"}");

        assertThat(created.get("versionNumber").asInt()).isEqualTo(1);
        assertThat(created.get("status").asText()).isEqualTo("DRAFT");
        // id do body é ignorado: o id vem da aplicação
        assertThat(created.get("id").asText()).isNotEqualTo(forgedId.toString());

        // e a "versão 999" nunca existiu: uma única versão numerada 1
        JsonNode list = listVersions(token, versionsUrl(workflowId), Map.of());
        assertThat(list.get("totalElements").asLong()).isEqualTo(1);
        assertThat(versionNumbers(list.get("content"))).containsExactly(1);
    }

    // ------------------------------------------------------------------
    // GET list
    // ------------------------------------------------------------------

    @Test
    void listIsOrderedByVersionNumberDescAndIgnoresClientSort() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Ordenação");
        UUID workflowId = createWorkflow(token, "Fluxo ordenado");
        createVersionNumber(token, workflowId);
        createVersionNumber(token, workflowId);
        createVersionNumber(token, workflowId);

        JsonNode list = listVersions(token, versionsUrl(workflowId),
                Map.of("sort", "versionNumber,asc"));

        assertThat(versionNumbers(list.get("content"))).containsExactly(3, 2, 1);
    }

    @Test
    void listPaginatesByRequestedSizeKeepingTotalElements() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Paginação");
        UUID workflowId = createWorkflow(token, "Fluxo paginado");
        createVersionNumber(token, workflowId);
        createVersionNumber(token, workflowId);
        createVersionNumber(token, workflowId);

        JsonNode page0 = listVersions(token, versionsUrl(workflowId), Map.of("size", "2"));
        assertThat(page0.get("content")).hasSize(2);
        assertThat(page0.get("totalElements").asLong()).isEqualTo(3);
        assertThat(page0.get("totalPages").asInt()).isEqualTo(2);
        assertThat(page0.get("number").asInt()).isEqualTo(0);
        assertThat(page0.get("size").asInt()).isEqualTo(2);
        assertThat(versionNumbers(page0.get("content"))).containsExactly(3, 2);

        JsonNode page1 = listVersions(token, versionsUrl(workflowId),
                Map.of("size", "2", "page", "1"));
        assertThat(page1.get("content")).hasSize(1);
        assertThat(page1.get("totalElements").asLong()).isEqualTo(3);
        assertThat(page1.get("number").asInt()).isEqualTo(1);
        assertThat(versionNumbers(page1.get("content"))).containsExactly(1);
    }

    @Test
    void listClampsRequestedPageSizeToMaximumOf100() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Clamp");
        UUID workflowId = createWorkflow(token, "Fluxo único");
        createVersionNumber(token, workflowId);

        JsonNode list = listVersions(token, versionsUrl(workflowId), Map.of("size", "1000"));
        assertThat(list.get("size").asInt()).isEqualTo(100);
    }

    @Test
    void listWithoutTokenReturns401() throws Exception {
        mockMvc.perform(get(versionsUrl(UUID.randomUUID())))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void listOfForeignWorkflowReturnsTheSame404AsUnknownWorkflow() throws Exception {
        String tokenA = registerAndLogin(uniqueEmail("owner"), "Dono");
        String tokenB = registerAndLogin(uniqueEmail("intruder"), "Intruso");
        UUID foreignWorkflow = createWorkflow(tokenA, "Segredo de A");
        createVersionNumber(tokenA, foreignWorkflow);

        MvcResult onForeign = mockMvc.perform(get(versionsUrl(foreignWorkflow))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult onUnknown = mockMvc.perform(get(versionsUrl(UUID.randomUUID()))
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenB)))
                .andExpect(status().isNotFound())
                .andReturn();

        assertThat(bodyOf(onForeign)).isEqualTo(bodyOf(onUnknown));
    }

    // ------------------------------------------------------------------
    // GET by id
    // ------------------------------------------------------------------

    @Test
    void getOfOwnVersionReturns200WithVersionFieldsOnly() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Leitor");
        UUID workflowId = createWorkflow(token, "Fluxo lido");
        UUID versionId = createVersionId(token, workflowId);

        mockMvc.perform(get(versionsUrl(workflowId) + "/" + versionId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(versionId.toString()))
                .andExpect(jsonPath("$.versionNumber").value(1))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty())
                .andExpect(jsonPath("$.workflow").doesNotExist())
                .andExpect(jsonPath("$.workflowId").doesNotExist())
                .andExpect(jsonPath("$.userId").doesNotExist());
    }

    @Test
    void getOfUnknownVersionReturns404WithBodyIdempotentAgainstRandomIds() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Leitor");
        UUID workflowId = createWorkflow(token, "Fluxo com versão");
        createVersionId(token, workflowId);

        UUID unknownVersion = UUID.randomUUID();
        UUID randomWorkflow = UUID.randomUUID();
        UUID anotherRandomVersion = UUID.randomUUID();

        MvcResult unknownUnderOwnWorkflow = mockMvc.perform(
                        get(versionsUrl(workflowId) + "/" + unknownVersion)
                                .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult fullyRandom = mockMvc.perform(
                        get(versionsUrl(randomWorkflow) + "/" + anotherRandomVersion)
                                .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound())
                .andReturn();

        // mesmo corpo nos dois caminhos — sem vazar qual dos ids era inválido
        assertThat(bodyOf(unknownUnderOwnWorkflow)).isEqualTo(bodyOf(fullyRandom));
        assertThat(new String(bodyOf(unknownUnderOwnWorkflow)))
                .doesNotContain(unknownVersion.toString(), randomWorkflow.toString(),
                        anotherRandomVersion.toString());
    }

    @Test
    void getWithWrongWorkflowIdOfTheSameUserReturns404() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Dois fluxos");
        UUID owningWorkflow = createWorkflow(token, "Fluxo dono da versão");
        UUID otherWorkflow = createWorkflow(token, "Outro fluxo do mesmo usuário");
        UUID versionId = createVersionId(token, owningWorkflow);

        // versão REAL e válida, mas servida sob o workflowId errado → 404
        MvcResult wrongWorkflow = mockMvc.perform(
                        get(versionsUrl(otherWorkflow) + "/" + versionId)
                                .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult randomPath = mockMvc.perform(
                        get(versionsUrl(UUID.randomUUID()) + "/" + UUID.randomUUID())
                                .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound())
                .andReturn();

        assertThat(bodyOf(wrongWorkflow)).isEqualTo(bodyOf(randomPath));

        // a versão segue normalmente no workflow correto
        mockMvc.perform(get(versionsUrl(owningWorkflow) + "/" + versionId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    // ------------------------------------------------------------------
    // publish — única transição DRAFT → ACTIVE
    // ------------------------------------------------------------------

    @Test
    void publishDraftReturns200ActiveAndPersists() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Publicador");
        UUID workflowId = createWorkflow(token, "Fluxo publicável");
        UUID versionId = createVersionId(token, workflowId);

        mockMvc.perform(publish(versionsUrl(workflowId), versionId, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(versionId.toString()))
                .andExpect(jsonPath("$.versionNumber").value(1))
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // persistência confirmada por leitura nova (não é só o corpo da resposta)
        mockMvc.perform(get(versionsUrl(workflowId) + "/" + versionId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        JsonNode list = listVersions(token, versionsUrl(workflowId), Map.of());
        assertThat(list.get("content").get(0).get("status").asText()).isEqualTo("ACTIVE");
    }

    @Test
    void publishOfAlreadyActiveVersionReturns409AndKeepsState() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Republish");
        UUID workflowId = createWorkflow(token, "Fluxo republicado");
        UUID versionId = createVersionId(token, workflowId);

        mockMvc.perform(publish(versionsUrl(workflowId), versionId, token))
                .andExpect(status().isOk());

        mockMvc.perform(publish(versionsUrl(workflowId), versionId, token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                // mensagem genérica fixa — sem ids, sem SQL, sem detalhes internos
                .andExpect(jsonPath("$.message").value(PUBLISHED_MESSAGE));

        // o conflito não altera nada: segue ACTIVE e não duplica versão
        mockMvc.perform(get(versionsUrl(workflowId) + "/" + versionId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        assertThat(countVersions(workflowId)).isEqualTo(1);
    }

    @Test
    void publishOfUnknownVersionReturns404WithIdempotentBody() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Publicador");
        UUID workflowId = createWorkflow(token, "Fluxo sem versão alvo");

        MvcResult unknownVersion = mockMvc.perform(
                        publish(versionsUrl(workflowId), UUID.randomUUID(), token))
                .andExpect(status().isNotFound())
                .andReturn();

        MvcResult unknownWorkflow = mockMvc.perform(
                        publish(versionsUrl(UUID.randomUUID()), UUID.randomUUID(), token))
                .andExpect(status().isNotFound())
                .andReturn();

        assertThat(bodyOf(unknownVersion)).isEqualTo(bodyOf(unknownWorkflow));
    }

    @Test
    void publishWithoutTokenReturns401() throws Exception {
        mockMvc.perform(post(versionsUrl(UUID.randomUUID()) + "/" + UUID.randomUUID() + "/publish"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    // ------------------------------------------------------------------
    // Sem volta para DRAFT / sem edição / sem DELETE de versão
    // ------------------------------------------------------------------

    @Test
    void activeVersionCannotBeEditedOrDeletedBecauseNoEndpointExists() throws Exception {
        String token = registerAndLogin(uniqueEmail(), "Histórico");
        UUID workflowId = createWorkflow(token, "Fluxo histórico");
        UUID versionId = createVersionId(token, workflowId);
        mockMvc.perform(publish(versionsUrl(workflowId), versionId, token))
                .andExpect(status().isOk());

        String versionUrl = versionsUrl(workflowId) + "/" + versionId;
        List<MockHttpServletRequestBuilder> attempts = List.of(
                put(versionUrl).header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DRAFT\"}"),
                patch(versionUrl).header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DRAFT\"}"),
                delete(versionUrl).header(HttpHeaders.AUTHORIZATION, bearer(token)),
                delete(versionsUrl(workflowId)).header(HttpHeaders.AUTHORIZATION, bearer(token)));

        // não há edição nem exclusão de versão: o método/caminho é recusado...
        for (MockHttpServletRequestBuilder attempt : attempts) {
            MvcResult refused = mockMvc.perform(attempt).andReturn();
            assertThat(refused.getResponse().getStatus()).isIn(404, 405);
        }

        // ...e a versão permanece ACTIVE (nenhuma transição de volta para DRAFT)
        mockMvc.perform(get(versionUrl)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.versionNumber").value(1));
    }

    // ------------------------------------------------------------------
    // Concorrência — numeração sem duplicar
    // ------------------------------------------------------------------

    @Test
    void concurrentCreatesOnSameWorkflowYieldDistinctSequentialNumbers() throws Exception {
        String email = uniqueEmail();
        String token = registerAndLogin(email, "Concorrência");
        UUID workflowId = createWorkflow(token, "Fluxo concorrido");
        Jwt jwt = jwtForUser(email);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch startGate = new CountDownLatch(1);
        try {
            Callable<Integer> first = () -> createVersionInThread(workflowId, jwt, startGate);
            Callable<Integer> second = () -> createVersionInThread(workflowId, jwt, startGate);
            Future<Integer> firstFuture = pool.submit(first);
            Future<Integer> secondFuture = pool.submit(second);

            startGate.countDown();

            List<Integer> numbers = List.of(
                    firstFuture.get(30, TimeUnit.SECONDS),
                    secondFuture.get(30, TimeUnit.SECONDS));

            // ambas as criações têm sucesso e recebem números distintos {1, 2}
            assertThat(numbers).containsExactlyInAnyOrder(1, 2);
            assertThat(countVersions(workflowId)).isEqualTo(2);
        } finally {
            pool.shutdownNow();
        }
    }

    /**
     * Chama o service diretamente (sem HTTP) com o SecurityContext da thread —
     * o {@code CurrentUser} lê o ThreadLocal, então cada worker autentica-se à
     * mão com o mesmo subject do JWT real.
     */
    private int createVersionInThread(UUID workflowId, Jwt jwt, CountDownLatch startGate)
            throws InterruptedException {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(jwt, null, List.of()));
        try {
            if (!startGate.await(30, TimeUnit.SECONDS)) {
                throw new IllegalStateException("Start gate não foi liberado");
            }
            return workflowVersionService.create(workflowId).versionNumber();
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    /** Mesmo formato de Jwt construído à mão usado por {@code CurrentUserTests}. */
    private Jwt jwtForUser(String email) {
        UUID userId = jdbcTemplate.queryForObject(
                "SELECT id FROM users WHERE email = ?", UUID.class, email);
        return new Jwt("worker-token", Instant.now(), Instant.now().plusSeconds(60),
                Map.of("alg", "HS256"), Map.of("sub", userId.toString()));
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private String uniqueEmail() {
        return "wfv-" + UUID.randomUUID() + "@flowforge.test";
    }

    private String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID() + "@flowforge.test";
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static String versionsUrl(UUID workflowId) {
        return "/api/workflows/" + workflowId + "/versions";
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

    private JsonNode postVersion(String token, UUID workflowId, String body) throws Exception {
        MvcResult result = mockMvc.perform(post(versionsUrl(workflowId))
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private int createVersionNumber(String token, UUID workflowId) throws Exception {
        return postVersion(token, workflowId, "{}").get("versionNumber").asInt();
    }

    private UUID createVersionId(String token, UUID workflowId) throws Exception {
        return UUID.fromString(postVersion(token, workflowId, "{}").get("id").asText());
    }

    private MockHttpServletRequestBuilder publish(String versionsUrl, UUID versionId, String token) {
        return post(versionsUrl + "/" + versionId + "/publish")
                .header(HttpHeaders.AUTHORIZATION, bearer(token));
    }

    private JsonNode listVersions(String token, String url, Map<String, String> params)
            throws Exception {
        MockHttpServletRequestBuilder request = get(url)
                .header(HttpHeaders.AUTHORIZATION, bearer(token));
        for (Map.Entry<String, String> param : params.entrySet()) {
            request = request.param(param.getKey(), param.getValue());
        }
        MvcResult result = mockMvc.perform(request)
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private List<Integer> versionNumbers(JsonNode content) {
        List<Integer> numbers = new ArrayList<>();
        for (JsonNode node : content) {
            numbers.add(node.get("versionNumber").asInt());
        }
        return numbers;
    }

    private long countVersions(UUID workflowId) {
        Long count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM workflow_versions WHERE workflow_id = ?",
                Long.class, workflowId);
        return count == null ? 0 : count;
    }

    private static byte[] bodyOf(MvcResult result) {
        return result.getResponse().getContentAsByteArray();
    }
}
