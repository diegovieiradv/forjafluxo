package com.flowforge.domain.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import com.flowforge.domain.enums.WorkflowStatus;
import com.flowforge.domain.model.Credential;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

/**
 * Isolamento de ownership na camada de consulta (IDOR): um workflow/credencial
 * pertencente ao usuário A só é visível via findByIdAndUser_Id/existsByIdAndUser_Id
 * para A — nunca para B. Um UUID de id conhecido não é autorização.
 */
@SpringBootTest
@Transactional
class OwnershipQueryIsolationTests {

    /** Hash BCrypt fictício (formato válido) — mesmo padrão dos testes de persistência. */
    private static final String DEMO_PASSWORD_HASH =
            "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

    private final WorkflowRepository workflowRepository;
    private final CredentialRepository credentialRepository;
    private final UserRepository userRepository;

    @Autowired
    OwnershipQueryIsolationTests(WorkflowRepository workflowRepository,
            CredentialRepository credentialRepository,
            UserRepository userRepository) {
        this.workflowRepository = workflowRepository;
        this.credentialRepository = credentialRepository;
        this.userRepository = userRepository;
    }

    @Test
    void workflowOwnedByAIsInvisibleToB() {
        User userA = createUser();
        User userB = createUser();
        UUID workflowId = createWorkflow(userA, "Fluxo privado de A").getId();

        // dono vê o próprio recurso
        assertThat(workflowRepository.findByIdAndUser_Id(workflowId, userA.getId()))
                .isPresent()
                .get().extracting(Workflow::getId).isEqualTo(workflowId);
        assertThat(workflowRepository.existsByIdAndUser_Id(workflowId, userA.getId())).isTrue();

        // outro usuário: mesmo ID conhecido → vazio/false (não revela existência)
        assertThat(workflowRepository.findByIdAndUser_Id(workflowId, userB.getId())).isEmpty();
        assertThat(workflowRepository.existsByIdAndUser_Id(workflowId, userB.getId())).isFalse();

        // id inexistente também vazio (mesmo resultado → anti-enumeração)
        assertThat(workflowRepository.findByIdAndUser_Id(UUID.randomUUID(), userA.getId()))
                .isEmpty();
        assertThat(workflowRepository.existsByIdAndUser_Id(UUID.randomUUID(), userA.getId()))
                .isFalse();
    }

    @Test
    void credentialOwnedByAIsInvisibleToB() {
        User userA = createUser();
        User userB = createUser();
        UUID credentialId = createCredential(userA, "Credencial privada de A").getId();

        assertThat(credentialRepository.findByIdAndUser_Id(credentialId, userA.getId()))
                .isPresent()
                .get().extracting(Credential::getId).isEqualTo(credentialId);
        assertThat(credentialRepository.existsByIdAndUser_Id(credentialId, userA.getId())).isTrue();

        assertThat(credentialRepository.findByIdAndUser_Id(credentialId, userB.getId())).isEmpty();
        assertThat(credentialRepository.existsByIdAndUser_Id(credentialId, userB.getId())).isFalse();

        assertThat(credentialRepository.findByIdAndUser_Id(UUID.randomUUID(), userA.getId()))
                .isEmpty();
        assertThat(credentialRepository.existsByIdAndUser_Id(UUID.randomUUID(), userA.getId()))
                .isFalse();
    }

    // ---------------------------------------------------------------------
    // fixtures locais (DomainTestFixtures é package-private em outro package)
    // ---------------------------------------------------------------------

    private User createUser() {
        User user = new User();
        user.setEmail("owner-" + UUID.randomUUID() + "@flowforge.test");
        user.setPasswordHash(DEMO_PASSWORD_HASH);
        return userRepository.saveAndFlush(user);
    }

    private Workflow createWorkflow(User owner, String name) {
        Workflow workflow = new Workflow();
        workflow.setUser(owner);
        workflow.setName(name);
        workflow.setStatus(WorkflowStatus.DRAFT);
        return workflowRepository.saveAndFlush(workflow);
    }

    private Credential createCredential(User owner, String name) {
        Credential credential = new Credential();
        credential.setUser(owner);
        credential.setName(name);
        credential.setType("api_key");
        return credentialRepository.saveAndFlush(credential);
    }
}
