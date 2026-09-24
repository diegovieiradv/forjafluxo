package com.flowforge.auth.dto;

/** Resposta de login: token Bearer no corpo JSON (nunca via cookie). */
public record LoginResponse(String token, String tokenType, long expiresIn) {
}
