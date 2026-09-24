package com.flowforge.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowforge.domain.model.User;
import com.flowforge.domain.repository.UserRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Testes de ponta a ponta da autenticação real (Bearer JWT + BCrypt).
 * Emails únicos por teste (UUID) para não depender de rollback/transação.
 */
@SpringBootTest
@AutoConfigureMockMvc
class AuthIntegrationTests {

    private static final String STRONG_PASSWORD = "Str0ngPassw0rd";
    private static final String GENERIC_LOGIN_ERROR = "Invalid email or password";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // 1 — register válido
    @Test
    void registerWithValidDataReturns201AndPersistsBcryptHash() throws Exception {
        String email = uniqueEmail();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson(email, "Alice", STRONG_PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.displayName").value("Alice"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        User saved = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(saved.getPasswordHash()).isNotEqualTo(STRONG_PASSWORD);
        assertThat(passwordEncoder.matches(STRONG_PASSWORD, saved.getPasswordHash())).isTrue();
    }

    // 2 — register com email duplicado
    @Test
    void registerDuplicatedEmailReturns409() throws Exception {
        String email = uniqueEmail();
        performRegister(email, "Alice", STRONG_PASSWORD).andExpect(status().isCreated());

        MvcResult conflict = performRegister(email, "Bob", "An0therPassw0rd")
                .andExpect(status().isConflict())
                .andReturn();

        JsonNode body = objectMapper.readTree(conflict.getResponse().getContentAsString());
        assertThat(body.get("status").asInt()).isEqualTo(409);
        assertThat(body.get("message").asText()).isNotBlank();
    }

    // 3 — register com email inválido
    @Test
    void registerWithInvalidEmailReturns400() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson("not-an-email", "Alice", STRONG_PASSWORD)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("email")));
    }

    // 4 — register com senha fraca
    @Test
    void registerWithWeakPasswordReturns400() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson(uniqueEmail(), "Alice", "alllowercase")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("password")));
    }

    // 5 — register sem campos
    @Test
    void registerWithoutFieldsReturns400() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    // 6 — login válido
    @Test
    void loginWithValidCredentialsReturnsBearerToken() throws Exception {
        String email = uniqueEmail();
        performRegister(email, "Alice", STRONG_PASSWORD).andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson(email, STRONG_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(86400));
    }

    // 7 — login com senha errada → 401 genérico
    @Test
    void loginWithWrongPasswordReturnsGeneric401() throws Exception {
        String email = uniqueEmail();
        performRegister(email, "Alice", STRONG_PASSWORD).andExpect(status().isCreated());

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson(email, "WrongPassw0rd")))
                .andExpect(status().isUnauthorized())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(body.get("message").asText()).isEqualTo(GENERIC_LOGIN_ERROR);
    }

    // 8 — login usuário inexistente → 401 com a MESMA mensagem (anti-enumeração)
    @Test
    void loginWithUnknownEmailReturnsSameGeneric401() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson(uniqueEmail(), STRONG_PASSWORD)))
                .andExpect(status().isUnauthorized())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(body.get("message").asText()).isEqualTo(GENERIC_LOGIN_ERROR);
    }

    // 9 — login sem campos
    @Test
    void loginWithoutFieldsReturns400() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    // 10 — /me com token válido
    @Test
    void meWithValidTokenReturnsProfileWithoutPasswordHash() throws Exception {
        String email = uniqueEmail();
        String token = registerAndLogin(email, "Me User");

        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.displayName").value("Me User"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    // 11 — /me sem token
    @Test
    void meWithoutTokenReturns401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    // 12 — /me com token inválido
    @Test
    void meWithInvalidTokenReturns401() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer not.a.valid.token"))
                .andExpect(status().isUnauthorized());
    }

    // 13 — health continua público (regressão)
    @Test
    void healthEndpointRemainsPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    // 14 — senha nunca em texto puro no banco
    @Test
    void passwordIsNeverStoredInPlaintext() throws Exception {
        String email = uniqueEmail();
        performRegister(email, "Alice", STRONG_PASSWORD).andExpect(status().isCreated());

        String stored = jdbcTemplate.queryForObject(
                "SELECT password_hash FROM users WHERE email = ?", String.class, email);

        assertThat(stored).isNotNull();
        assertThat(stored).isNotEqualTo(STRONG_PASSWORD);
        assertThat(stored).doesNotContain(STRONG_PASSWORD);
        // formato BCrypt: 60 chars, prefixo $2a$/$2b$/$2y$
        assertThat(stored).matches("\\$2[aby]\\$\\d{2}\\$[\\./A-Za-z0-9]{53}");
    }

    // ---------------------------------------------------------------------
    // helpers
    // ---------------------------------------------------------------------

    private String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@flowforge.test";
    }

    private String registerJson(String email, String displayName, String password) throws Exception {
        return objectMapper.writeValueAsString(Map.of(
                "email", email,
                "displayName", displayName,
                "password", password));
    }

    private String loginJson(String email, String password) throws Exception {
        return objectMapper.writeValueAsString(Map.of("email", email, "password", password));
    }

    private org.springframework.test.web.servlet.ResultActions performRegister(
            String email, String displayName, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registerJson(email, displayName, password)));
    }

    private String registerAndLogin(String email, String displayName) throws Exception {
        performRegister(email, displayName, STRONG_PASSWORD).andExpect(status().isCreated());
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson(email, STRONG_PASSWORD)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(login.getResponse().getContentAsString()).get("token").asText();
    }
}
