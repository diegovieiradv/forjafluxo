package com.flowforge.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import tools.jackson.databind.ObjectMapper;
import com.flowforge.domain.model.User;
import com.flowforge.domain.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/** P-01: fronteiras reais UTF-8, antes da codificação BCrypt e da persistência. */
@SpringBootTest
@AutoConfigureMockMvc
class RegistrationPasswordLimitIntegrationTests {

    private static final String LIMIT_ERROR = "password: must be at most 72 bytes in UTF-8";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @MockitoSpyBean
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void clearEncoderInvocations() {
        clearInvocations(passwordEncoder);
    }

    @Test
    void acceptsAscii71Bytes() throws Exception {
        assertAccepted(asciiPassword(71), 71);
    }

    @Test
    void acceptsAscii72Bytes() throws Exception {
        assertAccepted(asciiPassword(72), 72);
    }

    @Test
    void rejectsAscii73BytesBeforeEncodingOrPersistence() throws Exception {
        String password = asciiPassword(73);
        assertThat(utf8Bytes(password)).isEqualTo(73);
        assertRejected(password, true);
    }

    @Test
    void rejectsAscii128BytesBeforeEncodingOrPersistence() throws Exception {
        String password = asciiPassword(128);
        assertThat(utf8Bytes(password)).isEqualTo(128);
        assertRejected(password, true);
    }

    @Test
    void acceptsMultibyteExactly72BytesWithoutTransformingOriginal() throws Exception {
        // Leading whitespace, ASCII composition and 34 UTF-8 two-byte code points.
        String password = " Aa1" + "\u00e9".repeat(34);
        assertThat(password.length()).isLessThan(72);
        assertAccepted(password, 72);
    }

    @Test
    void rejectsMultibyteOver72BytesBelow72Characters() throws Exception {
        String password = "Aa1" + "\u00e9".repeat(35);
        assertThat(password.length()).isLessThan(72);
        assertThat(utf8Bytes(password)).isEqualTo(73);
        assertRejected(password, true);
    }

    @Test
    void preservesMinimumLengthValidation() throws Exception {
        assertRejected("Aa1xyzz", false);
    }

    @Test
    void preservesCompositionValidation() throws Exception {
        assertRejected("alllowercase", false);
    }

    @Test
    void preservesNullPasswordValidation() throws Exception {
        assertRejected(null, false);
    }

    @Test
    void preservesEmptyPasswordValidation() throws Exception {
        assertRejected("", false);
    }

    @Test
    void loginSucceedsAfterRegistrationAt72Bytes() throws Exception {
        String password = asciiPassword(72);
        String email = assertAccepted(password, 72);
        clearInvocations(passwordEncoder);
        assertLogin(email, password);
        verify(passwordEncoder, never()).encode(any());
    }

    @Test
    void loginAcceptsPreexistingBcryptHashWithoutReencodingOrChangingIt() throws Exception {
        String email = uniqueEmail();
        String password = "Aa1" + UUID.randomUUID();
        // Independent fixture, stored before login, never created by the new DTO path.
        String existingHash = new BCryptPasswordEncoder().encode(password);
        User user = new User();
        user.setEmail(email);
        user.setDisplayName("Legacy fixture");
        user.setPasswordHash(existingHash);
        userRepository.saveAndFlush(user);
        assertLogin(email, password);
        verify(passwordEncoder, never()).encode(any());
        assertThat(userRepository.findByEmailIgnoreCase(email).orElseThrow().getPasswordHash())
                .isEqualTo(existingHash);
    }

    @Test
    void preservesGenericInvalidCredentialsContract() throws Exception {
        String email = assertAccepted(asciiPassword(71), 71);
        clearInvocations(passwordEncoder);
        for (String target : new String[] {email, uniqueEmail()}) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "email", target, "password", "WrongPassword1"))))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.status").value(401))
                    .andExpect(jsonPath("$.error").value("Unauthorized"))
                    .andExpect(jsonPath("$.message").value("Invalid email or password"));
        }
        verify(passwordEncoder, never()).encode(any());
    }

    private String assertAccepted(String password, int expectedBytes) throws Exception {
        assertThat(utf8Bytes(password)).isEqualTo(expectedBytes);
        String email = uniqueEmail();
        register(email, password)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.token").doesNotExist());
        verify(passwordEncoder).encode(password);
        User saved = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(passwordEncoder.matches(password, saved.getPasswordHash())).isTrue();
        assertThat(saved.getPasswordHash()).startsWith("$2a$10$");
        return email;
    }

    private void assertRejected(String password, boolean limit) throws Exception {
        String email = uniqueEmail();
        var response = register(email, password)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value(containsString("password")))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.trace").doesNotExist())
                .andExpect(jsonPath("$.stackTrace").doesNotExist());
        if (limit) {
            response.andExpect(jsonPath("$.message").value(containsString(LIMIT_ERROR)));
        }
        MvcResult result = response.andReturn();
        String body = result.getResponse().getContentAsString();
        assertThat(objectMapper.readTree(body).size()).isEqualTo(3);
        if (password != null && !password.isEmpty()) {
            assertThat(body).doesNotContain(password);
        }
        assertThat(body).doesNotContain("$2a$", "$2b$", "$2y$", "IllegalArgumentException");
        verify(passwordEncoder, never()).encode(any());
        assertThat(userRepository.findByEmailIgnoreCase(email)).isEmpty();
    }

    private org.springframework.test.web.servlet.ResultActions register(String email, String password)
            throws Exception {
        Map<String, Object> body = new HashMap<>();
        body.put("email", email);
        body.put("displayName", "Boundary fixture");
        body.put("password", password);
        return mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private void assertLogin(String email, String password) throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email, "password", password))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(86400));
    }

    private static int utf8Bytes(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length;
    }

    private static String asciiPassword(int bytes) {
        return "Aa1" + "x".repeat(bytes - 3);
    }

    private static String uniqueEmail() {
        return "boundary-" + UUID.randomUUID() + "@flowforge.test";
    }
}
