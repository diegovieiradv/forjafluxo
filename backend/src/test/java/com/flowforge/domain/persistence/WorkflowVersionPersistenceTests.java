package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.flowforge.domain.enums.WorkflowVersionStatus;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
import com.flowforge.domain.repository.UserRepository;
import com.flowforge.domain.repository.WorkflowRepository;
import com.flowforge.domain.repository.WorkflowVersionRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class WorkflowVersionPersistenceTests {

    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    WorkflowVersionPersistenceTests(WorkflowVersionRepository workflowVersionRepository,
            WorkflowRepository workflowRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    private Workflow createWorkflow(String emailSuffix) {
        User user = new User();
        user.setEmail("version-owner-" + emailSuffix + "@flowforge.test");
        user.setPasswordHash(DomainTestFixtures.DEMO_PASSWORD_HASH);
        userRepository.saveAndFlush(user);

        Workflow workflow = new Workflow();
        workflow.setUser(user);
        workflow.setName("Workflow para versões");
        return workflowRepository.saveAndFlush(workflow);
    }

    @Test
    void roundTripPreservesFields() {
        Workflow workflow = createWorkflow("roundtrip");

        WorkflowVersion version = new WorkflowVersion();
        version.setWorkflow(workflow);
        version.setVersionNumber(1);
        version.setStatus(WorkflowVersionStatus.ACTIVE);

        workflowVersionRepository.saveAndFlush(version);
        entityManager.clear();

        WorkflowVersion found = workflowVersionRepository.findById(version.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(version.getId());
        assertThat(found.getWorkflow().getId()).isEqualTo(workflow.getId());
        assertThat(found.getVersionNumber()).isEqualTo(1);
        assertThat(found.getStatus()).isEqualTo(WorkflowVersionStatus.ACTIVE);
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getUpdatedAt()).isNotNull();
    }

    @Test
    void duplicateWorkflowAndVersionNumberViolatesUniqueConstraint() {
        Workflow workflow = createWorkflow("unique");

        WorkflowVersion first = new WorkflowVersion();
        first.setWorkflow(workflow);
        first.setVersionNumber(7);
        workflowVersionRepository.saveAndFlush(first);

        WorkflowVersion second = new WorkflowVersion();
        second.setWorkflow(workflow);
        second.setVersionNumber(7);

        assertThatThrownBy(() -> workflowVersionRepository.saveAndFlush(second))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
