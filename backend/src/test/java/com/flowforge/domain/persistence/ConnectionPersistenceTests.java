package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.LinkedHashMap;
import java.util.Map;

import com.flowforge.domain.model.Connection;
import com.flowforge.domain.model.Node;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
import com.flowforge.domain.repository.ConnectionRepository;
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
class ConnectionPersistenceTests {

    private final ConnectionRepository connectionRepository;
    private final NodeRepository nodeRepository;
    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    ConnectionPersistenceTests(ConnectionRepository connectionRepository,
            NodeRepository nodeRepository,
            WorkflowVersionRepository workflowVersionRepository,
            WorkflowRepository workflowRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.connectionRepository = connectionRepository;
        this.nodeRepository = nodeRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    private WorkflowVersion createWorkflowVersion(String emailSuffix) {
        User user = new User();
        user.setEmail("connection-owner-" + emailSuffix + "@flowforge.test");
        user.setPasswordHash(DomainTestFixtures.DEMO_PASSWORD_HASH);
        userRepository.saveAndFlush(user);

        Workflow workflow = new Workflow();
        workflow.setUser(user);
        workflow.setName("Workflow das conexões");
        workflowRepository.saveAndFlush(workflow);

        WorkflowVersion version = new WorkflowVersion();
        version.setWorkflow(workflow);
        version.setVersionNumber(1);
        return workflowVersionRepository.saveAndFlush(version);
    }

    private Node createNode(WorkflowVersion version, String key) {
        Node node = new Node();
        node.setWorkflowVersion(version);
        node.setNodeKey(key);
        node.setNodeType("generic");
        return nodeRepository.saveAndFlush(node);
    }

    @Test
    void roundTripPreservesFieldsAndMetadataJsonb() {
        WorkflowVersion version = createWorkflowVersion("roundtrip");
        Node source = createNode(version, "source-node");
        Node target = createNode(version, "target-node");

        Map<String, Object> style = new LinkedHashMap<>();
        style.put("stroke", "#ff0000");
        style.put("animated", true);

        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("label", "edge-1");
        metadata.put("weight", 2);
        metadata.put("style", style);

        Connection connection = new Connection();
        connection.setWorkflowVersionId(version.getId());
        connection.setSourceNodeId(source.getId());
        connection.setTargetNodeId(target.getId());
        connection.setSourceHandle("out");
        connection.setTargetHandle("in");
        connection.setMetadata(metadata);

        connectionRepository.saveAndFlush(connection);
        entityManager.clear();

        Connection found = connectionRepository.findById(connection.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(connection.getId());
        assertThat(found.getWorkflowVersionId()).isEqualTo(version.getId());
        assertThat(found.getSourceNodeId()).isEqualTo(source.getId());
        assertThat(found.getTargetNodeId()).isEqualTo(target.getId());
        assertThat(found.getSourceHandle()).isEqualTo("out");
        assertThat(found.getTargetHandle()).isEqualTo("in");

        assertThat(found.getMetadata()).isNotNull();
        assertThat(found.getMetadata()).containsEntry("label", "edge-1");
        assertThat(found.getMetadata()).containsEntry("weight", 2);
        Object styleRoundTrip = found.getMetadata().get("style");
        assertThat(styleRoundTrip).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> styleMap = (Map<String, Object>) styleRoundTrip;
        assertThat(styleMap).containsEntry("stroke", "#ff0000");
        assertThat(styleMap).containsEntry("animated", true);
    }

    @Test
    void selfLoopViolatesSourceDifferentFromTargetCheck() {
        WorkflowVersion version = createWorkflowVersion("selfloop");
        Node node = createNode(version, "self-loop-node");

        Connection connection = new Connection();
        connection.setWorkflowVersionId(version.getId());
        connection.setSourceNodeId(node.getId());
        connection.setTargetNodeId(node.getId());

        assertThatThrownBy(() -> connectionRepository.saveAndFlush(connection))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void nullMetadataIsAllowed() {
        WorkflowVersion version = createWorkflowVersion("nullmeta");
        Node source = createNode(version, "null-meta-source");
        Node target = createNode(version, "null-meta-target");

        Connection connection = new Connection();
        connection.setWorkflowVersionId(version.getId());
        connection.setSourceNodeId(source.getId());
        connection.setTargetNodeId(target.getId());

        connectionRepository.saveAndFlush(connection);
        entityManager.clear();

        Connection found = connectionRepository.findById(connection.getId()).orElseThrow();
        assertThat(found.getMetadata()).isNull();
        assertThat(found.getSourceHandle()).isNull();
        assertThat(found.getTargetHandle()).isNull();
    }
}
