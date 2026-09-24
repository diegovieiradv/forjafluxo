package com.flowforge.auth.security;

import java.util.UUID;

import com.flowforge.auth.exception.InvalidTokenException;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/**
 * Único ponto de leitura do usuário autenticado: {@code SecurityContextHolder} →
 * principal {@code Jwt} → {@code UUID} da claim {@code sub}.
 *
 * <p>Centraliza o que antes era parsing manual espalhado nos controllers
 * ({@code Jwt.getSubject()} → {@code UUID.fromString}). <b>Não</b> revalida a
 * assinatura do token — o resource server (SecurityConfig) já fez isso antes do
 * request chegar ao controller; aqui só interpretamos o principal confiável.
 *
 * <p>Política 401/403/404 da API:
 * <ul>
 *   <li><b>401</b> — sem token, token inválido/expirado (entry point) ou principal
 *       ausente/inválido nesta leitura ({@link InvalidTokenException}, já mapeado).</li>
 *   <li><b>403</b> — autenticado sem permissão quando a proibição não depende da
 *       existência do recurso (AccessDeniedHandler).</li>
 *   <li><b>404</b> — recurso privado inexistente OU de outro usuário → 404 genérico
 *       anti-enumeração ({@code ResourceNotFoundException}).</li>
 * </ul>
 *
 * <p>Uso previsto em endpoints protegidos (todo request autenticado tem principal
 * Jwt); se o contexto estiver vazio ou o principal não for Jwt/UUID válido, lança
 * {@link InvalidTokenException} (401) em vez de retornar null.
 *
 * <p>Sem method security ({@code @PreAuthorize}) nesta etapa: ownership fica nas
 * consultas ownership-aware dos repositories.
 */
@Component
public class CurrentUser {

    /** UUID do usuário autenticado (claim {@code sub} do JWT). @throws InvalidTokenException 401 */
    public UUID getUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            throw new InvalidTokenException();
        }
        String subject = jwt.getSubject();
        if (subject == null) {
            throw new InvalidTokenException();
        }
        try {
            return UUID.fromString(subject);
        } catch (IllegalArgumentException ex) {
            throw new InvalidTokenException();
        }
    }
}
