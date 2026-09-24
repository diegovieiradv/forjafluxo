package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;

import com.flowforge.domain.model.Credential;
import com.flowforge.domain.model.User;
import com.flowforge.domain.repository.CredentialRepository;
import com.flowforge.domain.repository.UserRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class CredentialPersistenceTests {

    private final CredentialRepository credentialRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    CredentialPersistenceTests(CredentialRepository credentialRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.credentialRepository = credentialRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    private User createUser(String email) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(DomainTestFixtures.DEMO_PASSWORD_HASH);
        return userRepository.saveAndFlush(user);
    }

    @Test
    void roundTripPreservesByteSecret() {
        User user = createUser("credential-secret@flowforge.test");
        byte[] secret = {0x01, 0x02, 0x03, 0x7F, (byte) 0xFF, 0x00};

        Credential credential = new Credential();
        credential.setUser(user);
        credential.setName("API Key de teste");
        credential.setType("api_key");
        credential.setSecret(secret);

        credentialRepository.saveAndFlush(credential);
        entityManager.clear();

        Credential found = credentialRepository.findById(credential.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(credential.getId());
        assertThat(found.getUser().getId()).isEqualTo(user.getId());
        assertThat(found.getName()).isEqualTo("API Key de teste");
        assertThat(found.getType()).isEqualTo("api_key");
        assertArrayEquals(secret, found.getSecret());
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getUpdatedAt()).isNotNull();
    }

    @Test
    void nullSecretIsAllowed() {
        User user = createUser("credential-null@flowforge.test");

        Credential credential = new Credential();
        credential.setUser(user);
        credential.setName("Credencial sem secret");
        credential.setType("oauth2");
        credential.setSecret(null);

        credentialRepository.saveAndFlush(credential);
        entityManager.clear();

        Credential found = credentialRepository.findById(credential.getId()).orElseThrow();
        assertThat(found.getSecret()).isNull();
    }

    @Test
    void missingNameViolatesNotNull() {
        User user = createUser("credential-noname@flowforge.test");

        Credential credential = new Credential();
        credential.setUser(user);
        credential.setType("api_key");

        assertThatThrownBy(() -> credentialRepository.saveAndFlush(credential))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
