package com.flowforge.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Payload de login — validação mínima; a política de senha vale só no registro. */
public record LoginRequest(
        @NotBlank(message = "must not be blank")
        @Email(message = "must be a valid email address")
        @Size(max = 320, message = "must be at most 320 characters")
        String email,

        @NotBlank(message = "must not be blank")
        @Size(max = 128, message = "must be at most 128 characters")
        String password) {
}
