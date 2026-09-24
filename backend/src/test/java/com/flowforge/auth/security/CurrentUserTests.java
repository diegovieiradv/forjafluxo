package com.flowforge.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.flowforge.auth.exception.InvalidTokenException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Testes unitários do CurrentUser: leitura do userId a partir do SecurityContextHolder.
 * Contexto montado à mão (sem subir Spring) — o caminho real com filtro JWT é
 * coberto pelos testes de integração do /me.
 */
class CurrentUserTests {

    private final CurrentUser currentUser = new CurrentUser();

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void getUserIdWithValidJwtPrincipalReturnsSubjectUuid() {
        UUID expected = UUID.randomUUID();
        authenticate(jwtWithSubject(expected.toString()));

        assertThat(currentUser.getUserId()).isEqualTo(expected);
    }

    @Test
    void getUserIdWithoutAuthenticationThrowsInvalidToken() {
        SecurityContextHolder.clearContext();

        assertThatThrownBy(currentUser::getUserId)
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void getUserIdWithNonJwtPrincipalThrowsInvalidToken() {
        // ex.: principal anonymous ("anonymousUser") em contexto sem JWT real
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("anonymousUser", null, List.of()));

        assertThatThrownBy(currentUser::getUserId)
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void getUserIdWithNonUuidSubjectThrowsInvalidToken() {
        authenticate(jwtWithSubject("not-a-uuid"));

        assertThatThrownBy(currentUser::getUserId)
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void getUserIdWithNullSubjectThrowsInvalidToken() {
        // claims não vazias (exigência do construtor Jwt) mas sem a claim "sub"
        Jwt jwt = new Jwt("token", Instant.now(), Instant.now().plusSeconds(60),
                Map.of("alg", "HS256"), Map.of("iss", "flowforge"));
        authenticate(jwt);

        assertThatThrownBy(currentUser::getUserId)
                .isInstanceOf(InvalidTokenException.class);
    }

    private static Jwt jwtWithSubject(String subject) {
        return new Jwt("token", Instant.now(), Instant.now().plusSeconds(60),
                Map.of("alg", "HS256"), Map.of("sub", subject));
    }

    private static void authenticate(Jwt jwt) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(jwt, null, List.of()));
    }
}
