package com.flowforge.auth.exception;

/** Claim subject inválida/usuário não encontrado no /me → 401. */
public class InvalidTokenException extends RuntimeException {

    public InvalidTokenException() {
        super("Unauthorized");
    }
}
