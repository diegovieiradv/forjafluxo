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
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class UserPersistenceTests {

    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    UserPersistenceTests(UserRepository userRepository, EntityManager entityManager) {
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    @Test
    void roundTripPreservesFields() {
        User user = new User();
        user.setEmail("roundtrip@flowforge.test");
        user.setDisplayName("Round Trip");

        userRepository.saveAndFlush(user);
        entityManager.clear();

        User found = userRepository.findById(user.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(user.getId());
        assertThat(found.getEmail()).isEqualTo("roundtrip@flowforge.test");
        assertThat(found.getDisplayName()).isEqualTo("Round Trip");
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getUpdatedAt()).isNotNull();
    }

    @Test
    void duplicateEmailViolatesUniqueConstraint() {
        User first = new User();
        first.setEmail("duplicate@flowforge.test");
        userRepository.saveAndFlush(first);

        User second = new User();
        second.setEmail("duplicate@flowforge.test");

        assertThatThrownBy(() -> userRepository.saveAndFlush(second))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
