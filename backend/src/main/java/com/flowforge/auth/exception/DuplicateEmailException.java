package com.flowforge.auth.exception;

/** E-mail já cadastrado → 409 (não revela nada além do conflito). */
public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException() {
        super("Email already registered");
    }
}
