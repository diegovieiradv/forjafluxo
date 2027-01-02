package com.flowforge.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Payload de registro. Política de senha: 8–128 chars, >= 1 minúscula,
 * >= 1 maiúscula e >= 1 dígito (regex simples, validada pelo Bean Validation),
 * subordinada ao limite de 72 bytes UTF-8 do BCrypt.
 */
public record RegisterRequest(
        @NotBlank(message = "must not be blank")
        @Email(message = "must be a valid email address")
        @Size(max = 320, message = "must be at most 320 characters")
        String email,

        @Size(max = 100, message = "must be at most 100 characters")
        String displayName,

        @NotBlank(message = "must not be blank")
        @Size(min = 8, max = 128, message = "must be between 8 and 128 characters")
        @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).*$",
                message = "must include at least one lowercase letter, one uppercase letter and one digit")
        @Utf8PasswordLimit
        String password) {
}
