package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.flowforge.domain.enums.WorkflowStatus;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.repository.UserRepository;
import com.flowforge.domain.repository.WorkflowRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class WorkflowPersistenceTests {

    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    WorkflowPersistenceTests(WorkflowRepository workflowRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    @Test
    void roundTripPreservesFields() {
        User user = new User();
        user.setEmail("workflow-owner@flowforge.test");
        user.setPasswordHash(DomainTestFixtures.DEMO_PASSWORD_HASH);
        userRepository.saveAndFlush(user);

        Workflow workflow = new Workflow();
        workflow.setUser(user);
        workflow.setName("Fluxo de teste");
        workflow.setDescription("Descrição longa do workflow");
        workflow.setStatus(WorkflowStatus.ACTIVE);

        workflowRepository.saveAndFlush(workflow);
        entityManager.clear();

        Workflow found = workflowRepository.findById(workflow.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(workflow.getId());
        assertThat(found.getName()).isEqualTo("Fluxo de teste");
        assertThat(found.getDescription()).isEqualTo("Descrição longa do workflow");
        assertThat(found.getStatus()).isEqualTo(WorkflowStatus.ACTIVE);
        assertThat(found.getUser().getId()).isEqualTo(user.getId());
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getUpdatedAt()).isNotNull();
    }

    @Test
    void missingUserViolatesNotNull() {
        Workflow workflow = new Workflow();
        workflow.setName("sem usuario");
        workflow.setStatus(WorkflowStatus.DRAFT);

        assertThatThrownBy(() -> workflowRepository.saveAndFlush(workflow))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
