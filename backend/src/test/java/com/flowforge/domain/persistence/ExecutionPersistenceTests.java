package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import com.flowforge.domain.enums.ExecutionStatus;
import com.flowforge.domain.model.Execution;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
import com.flowforge.domain.repository.ExecutionRepository;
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
class ExecutionPersistenceTests {

    private final ExecutionRepository executionRepository;
    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    ExecutionPersistenceTests(ExecutionRepository executionRepository,
            WorkflowVersionRepository workflowVersionRepository,
            WorkflowRepository workflowRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.executionRepository = executionRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    private WorkflowVersion createWorkflowVersion(String emailSuffix) {
        User user = new User();
        user.setEmail("execution-owner-" + emailSuffix + "@flowforge.test");
        user.setPasswordHash(DomainTestFixtures.DEMO_PASSWORD_HASH);
        userRepository.saveAndFlush(user);

        Workflow workflow = new Workflow();
        workflow.setUser(user);
        workflow.setName("Workflow das execuções");
        workflowRepository.saveAndFlush(workflow);

        WorkflowVersion version = new WorkflowVersion();
        version.setWorkflow(workflow);
        version.setVersionNumber(1);
        return workflowVersionRepository.saveAndFlush(version);
    }

    @Test
    void roundTripPreservesStatusInstantsAndErrorJsonb() {
        WorkflowVersion version = createWorkflowVersion("roundtrip");
        Instant startedAt = Instant.parse("2026-03-01T12:30:45.123456Z");
        Instant finishedAt = Instant.parse("2026-03-01T12:31:00.654321Z");

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("retryable", true);
        detail.put("attempt", 3);

        Map<String, Object> error = new LinkedHashMap<>();
        error.put("code", "TIMEOUT");
        error.put("message", "execucao expirou");
        error.put("detail", detail);

        Execution execution = new Execution();
        execution.setWorkflowVersion(version);
        execution.setStatus(ExecutionStatus.SUCCESS);
        execution.setStartedAt(startedAt);
        execution.setFinishedAt(finishedAt);
        execution.setError(error);

        executionRepository.saveAndFlush(execution);
        entityManager.clear();

        Execution found = executionRepository.findById(execution.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(execution.getId());
        assertThat(found.getWorkflowVersion().getId()).isEqualTo(version.getId());
        // Enum round-trip (EnumType.STRING contra o CHECK do banco)
        assertThat(found.getStatus()).isEqualTo(ExecutionStatus.SUCCESS);
        // Instantes preservados (TIMESTAMPTZ)
        assertThat(found.getStartedAt()).isEqualTo(startedAt);
        assertThat(found.getFinishedAt()).isEqualTo(finishedAt);
        // error JSONB round-trip
        assertThat(found.getError()).isNotNull();
        assertThat(found.getError()).containsEntry("code", "TIMEOUT");
        assertThat(found.getError()).containsEntry("message", "execucao expirou");
        Object detailRoundTrip = found.getError().get("detail");
        assertThat(detailRoundTrip).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> detailMap = (Map<String, Object>) detailRoundTrip;
        assertThat(detailMap).containsEntry("retryable", true);
        assertThat(detailMap).containsEntry("attempt", 3);
    }

    @Test
    void nullInstantsAndErrorAreAllowed() {
        WorkflowVersion version = createWorkflowVersion("nulls");

        Execution execution = new Execution();
        execution.setWorkflowVersion(version);
        execution.setStatus(ExecutionStatus.PENDING);

        executionRepository.saveAndFlush(execution);
        entityManager.clear();

        Execution found = executionRepository.findById(execution.getId()).orElseThrow();
        assertThat(found.getStatus()).isEqualTo(ExecutionStatus.PENDING);
        assertThat(found.getStartedAt()).isNull();
        assertThat(found.getFinishedAt()).isNull();
        assertThat(found.getError()).isNull();
    }

    @Test
    void missingWorkflowVersionViolatesNotNull() {
        Execution execution = new Execution();
        execution.setStatus(ExecutionStatus.PENDING);

        assertThatThrownBy(() -> executionRepository.saveAndFlush(execution))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
