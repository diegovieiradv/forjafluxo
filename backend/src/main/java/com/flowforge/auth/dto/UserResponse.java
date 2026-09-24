package com.flowforge.auth.dto;

import java.time.Instant;
import java.util.UUID;

import com.flowforge.domain.model.User;

/** Visão pública do usuário — o hash de senha nunca sai daqui (DTO sem o campo). */
public record UserResponse(UUID id, String email, String displayName, Instant createdAt) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getDisplayName(), user.getCreatedAt());
    }
}
