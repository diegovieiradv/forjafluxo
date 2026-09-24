package com.flowforge.auth.exception;

/**
 * Falha de login → 401 com mensagem genérica única para usuário inexistente
 * e senha incorreta (anti-enumeração de contas).
 */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Invalid email or password");
    }
}
