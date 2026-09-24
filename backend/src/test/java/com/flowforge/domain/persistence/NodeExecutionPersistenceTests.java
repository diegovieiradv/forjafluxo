package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import com.flowforge.domain.enums.NodeExecutionStatus;
import com.flowforge.domain.model.Execution;
import com.flowforge.domain.model.Node;
import com.flowforge.domain.model.NodeExecution;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
import com.flowforge.domain.repository.ExecutionRepository;
import com.flowforge.domain.repository.NodeExecutionRepository;
import com.flowforge.domain.repository.NodeRepository;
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
class NodeExecutionPersistenceTests {

    private final NodeExecutionRepository nodeExecutionRepository;
    private final ExecutionRepository executionRepository;
    private final NodeRepository nodeRepository;
    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    NodeExecutionPersistenceTests(NodeExecutionRepository nodeExecutionRepository,
            ExecutionRepository executionRepository,
            NodeRepository nodeRepository,
            WorkflowVersionRepository workflowVersionRepository,
            WorkflowRepository workflowRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.nodeExecutionRepository = nodeExecutionRepository;
        this.executionRepository = executionRepository;
        this.nodeRepository = nodeRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    private Execution createExecution(String emailSuffix) {
        User user = new User();
        user.setEmail("node-exec-owner-" + emailSuffix + "@flowforge.test");
        user.setPasswordHash(DomainTestFixtures.DEMO_PASSWORD_HASH);
        userRepository.saveAndFlush(user);

        Workflow workflow = new Workflow();
        workflow.setUser(user);
        workflow.setName("Workflow das execuções de node");
        workflowRepository.saveAndFlush(workflow);

        WorkflowVersion version = new WorkflowVersion();
        version.setWorkflow(workflow);
        version.setVersionNumber(1);
        workflowVersionRepository.saveAndFlush(version);

        Execution execution = new Execution();
        execution.setWorkflowVersion(version);
        return executionRepository.saveAndFlush(execution);
    }

    private Node createNode(Execution execution, String key) {
        Node node = new Node();
        node.setWorkflowVersion(execution.getWorkflowVersion());
        node.setNodeKey(key);
        node.setNodeType("generic");
        return nodeRepository.saveAndFlush(node);
    }

    @Test
    void roundTripPreservesJsonbMapsInstantsAndStatus() {
        Execution execution = createExecution("roundtrip");
        Node node = createNode(execution, "step-node");
        Instant startedAt = Instant.parse("2026-03-02T09:00:00.111222Z");
        Instant finishedAt = Instant.parse("2026-03-02T09:00:02.333444Z");

        Map<String, Object> inputMeta = new LinkedHashMap<>();
        inputMeta.put("source", "webhook");

        Map<String, Object> inputData = new LinkedHashMap<>();
        inputData.put("query", "olá mundo");
        inputData.put("meta", inputMeta);

        Map<String, Object> outputData = new LinkedHashMap<>();
        outputData.put("items", 42);
        outputData.put("ok", true);

        Map<String, Object> error = new LinkedHashMap<>();
        error.put("code", "PARTIAL_FAILURE");
        error.put("message", "um item falhou");

        NodeExecution nodeExecution = new NodeExecution();
        nodeExecution.setExecution(execution);
        nodeExecution.setNode(node);
        nodeExecution.setStatus(NodeExecutionStatus.RUNNING);
        nodeExecution.setInputData(inputData);
        nodeExecution.setOutputData(outputData);
        nodeExecution.setError(error);
        nodeExecution.setStartedAt(startedAt);
        nodeExecution.setFinishedAt(finishedAt);

        nodeExecutionRepository.saveAndFlush(nodeExecution);
        entityManager.clear();

        NodeExecution found = nodeExecutionRepository.findById(nodeExecution.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(nodeExecution.getId());
        assertThat(found.getExecution().getId()).isEqualTo(execution.getId());
        assertThat(found.getNode().getId()).isEqualTo(node.getId());
        assertThat(found.getStatus()).isEqualTo(NodeExecutionStatus.RUNNING);
        assertThat(found.getStartedAt()).isEqualTo(startedAt);
        assertThat(found.getFinishedAt()).isEqualTo(finishedAt);

        // inputData JSONB round-trip (com aninhado)
        assertThat(found.getInputData()).isNotNull();
        assertThat(found.getInputData()).containsEntry("query", "olá mundo");
        Object metaRoundTrip = found.getInputData().get("meta");
        assertThat(metaRoundTrip).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> metaMap = (Map<String, Object>) metaRoundTrip;
        assertThat(metaMap).containsEntry("source", "webhook");

        // outputData JSONB round-trip
        assertThat(found.getOutputData()).isNotNull();
        assertThat(found.getOutputData()).containsEntry("items", 42);
        assertThat(found.getOutputData()).containsEntry("ok", true);

        // error JSONB round-trip
        assertThat(found.getError()).isNotNull();
        assertThat(found.getError()).containsEntry("code", "PARTIAL_FAILURE");
        assertThat(found.getError()).containsEntry("message", "um item falhou");
    }

    @Test
    void nullJsonbMapsAndInstantsAreAllowed() {
        Execution execution = createExecution("nulls");
        Node node = createNode(execution, "null-step-node");

        NodeExecution nodeExecution = new NodeExecution();
        nodeExecution.setExecution(execution);
        nodeExecution.setNode(node);
        nodeExecution.setStatus(NodeExecutionStatus.PENDING);

        nodeExecutionRepository.saveAndFlush(nodeExecution);
        entityManager.clear();

        NodeExecution found = nodeExecutionRepository.findById(nodeExecution.getId()).orElseThrow();
        assertThat(found.getStatus()).isEqualTo(NodeExecutionStatus.PENDING);
        assertThat(found.getInputData()).isNull();
        assertThat(found.getOutputData()).isNull();
        assertThat(found.getError()).isNull();
        assertThat(found.getStartedAt()).isNull();
        assertThat(found.getFinishedAt()).isNull();
    }

    @Test
    void missingExecutionViolatesNotNull() {
        Execution execution = createExecution("noexec");
        Node node = createNode(execution, "orphan-step-node");

        NodeExecution nodeExecution = new NodeExecution();
        nodeExecution.setNode(node);
        nodeExecution.setStatus(NodeExecutionStatus.PENDING);

        assertThatThrownBy(() -> nodeExecutionRepository.saveAndFlush(nodeExecution))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
