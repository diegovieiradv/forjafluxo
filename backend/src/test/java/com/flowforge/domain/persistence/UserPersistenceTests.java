package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.flowforge.domain.model.User;
import com.flowforge.domain.repository.UserRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class UserPersistenceTests {

    private final UserRepository userRepository;
    private final EntityManager entityManager;
    private final PasswordEncoder passwordEncoder;

    @Autowired
    UserPersistenceTests(UserRepository userRepository, EntityManager entityManager,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.entityManager = entityManager;
        this.passwordEncoder = passwordEncoder;
    }

    @Test
    void roundTripPreservesFields() {
        String encodedPassword = passwordEncoder.encode("dummy-password");

        User user = new User();
        user.setEmail("roundtrip@flowforge.test");
        user.setDisplayName("Round Trip");
        user.setPasswordHash(encodedPassword);

        userRepository.saveAndFlush(user);
        entityManager.clear();

        User found = userRepository.findById(user.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(user.getId());
        assertThat(found.getEmail()).isEqualTo("roundtrip@flowforge.test");
        assertThat(found.getDisplayName()).isEqualTo("Round Trip");
        assertThat(found.getPasswordHash()).isEqualTo(encodedPassword);
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getUpdatedAt()).isNotNull();
    }

    @Test
    void duplicateEmailViolatesUniqueConstraint() {
        User first = new User();
        first.setEmail("duplicate@flowforge.test");
        first.setPasswordHash(passwordEncoder.encode("dummy-password"));
        userRepository.saveAndFlush(first);

        User second = new User();
        second.setEmail("duplicate@flowforge.test");
        second.setPasswordHash(passwordEncoder.encode("dummy-password"));

        assertThatThrownBy(() -> userRepository.saveAndFlush(second))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void passwordHashIsRequiredBySchema() {
        User user = new User();
        user.setEmail("missing-hash@flowforge.test");

        // Coluna NOT NULL (V2): persistir sem hash deve estourar no banco.
        assertThatThrownBy(() -> userRepository.saveAndFlush(user))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
