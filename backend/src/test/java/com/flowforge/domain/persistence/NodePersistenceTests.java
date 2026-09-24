package com.flowforge.domain.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.flowforge.domain.model.Node;
import com.flowforge.domain.model.User;
import com.flowforge.domain.model.Workflow;
import com.flowforge.domain.model.WorkflowVersion;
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
class NodePersistenceTests {

    private final NodeRepository nodeRepository;
    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;

    @Autowired
    NodePersistenceTests(NodeRepository nodeRepository,
            WorkflowVersionRepository workflowVersionRepository,
            WorkflowRepository workflowRepository,
            UserRepository userRepository,
            EntityManager entityManager) {
        this.nodeRepository = nodeRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    private WorkflowVersion createWorkflowVersion(String emailSuffix) {
        User user = new User();
        user.setEmail("node-owner-" + emailSuffix + "@flowforge.test");
        user.setPasswordHash(DomainTestFixtures.DEMO_PASSWORD_HASH);
        userRepository.saveAndFlush(user);

        Workflow workflow = new Workflow();
        workflow.setUser(user);
        workflow.setName("Workflow dos nodes");
        workflowRepository.saveAndFlush(workflow);

        WorkflowVersion version = new WorkflowVersion();
        version.setWorkflow(workflow);
        version.setVersionNumber(1);
        return workflowVersionRepository.saveAndFlush(version);
    }

    @Test
    void roundTripPreservesFieldsAndNestedJsonbConfig() {
        WorkflowVersion version = createWorkflowVersion("roundtrip");

        Map<String, Object> retry = new LinkedHashMap<>();
        retry.put("retries", 3);
        retry.put("fallback", "backup");

        Map<String, Object> config = new LinkedHashMap<>();
        config.put("prompt", "hello world");
        config.put("temperature", 0.7);
        config.put("retry", retry);
        config.put("tags", List.of("alpha", "beta"));

        Node node = new Node();
        node.setWorkflowVersion(version);
        node.setNodeKey("node-a");
        node.setNodeType("generic");
        node.setPositionX(120.5);
        node.setPositionY(-40.25);
        node.setConfig(config);

        nodeRepository.saveAndFlush(node);
        entityManager.clear();

        Node found = nodeRepository.findById(node.getId()).orElseThrow();
        assertThat(found.getId()).isEqualTo(node.getId());
        assertThat(found.getWorkflowVersion().getId()).isEqualTo(version.getId());
        assertThat(found.getNodeKey()).isEqualTo("node-a");
        assertThat(found.getNodeType()).isEqualTo("generic");
        assertThat(found.getPositionX()).isEqualTo(120.5);
        assertThat(found.getPositionY()).isEqualTo(-40.25);

        // Round-trip do config JSONB com mapa aninhado
        assertThat(found.getConfig()).isNotNull();
        assertThat(found.getConfig()).containsEntry("prompt", "hello world");
        assertThat((Double) found.getConfig().get("temperature")).isEqualTo(0.7);
        Object retryRoundTrip = found.getConfig().get("retry");
        assertThat(retryRoundTrip).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> retryMap = (Map<String, Object>) retryRoundTrip;
        assertThat(retryMap).containsEntry("retries", 3);
        assertThat(retryMap).containsEntry("fallback", "backup");
        Object tagsRoundTrip = found.getConfig().get("tags");
        assertThat(tagsRoundTrip).isInstanceOf(List.class);
        @SuppressWarnings("unchecked")
        List<Object> tags = (List<Object>) tagsRoundTrip;
        assertThat(tags).containsExactly("alpha", "beta");
    }

    @Test
    void duplicateNodeKeyInSameVersionViolatesUniqueConstraint() {
        WorkflowVersion version = createWorkflowVersion("unique");

        Node first = new Node();
        first.setWorkflowVersion(version);
        first.setNodeKey("duplicated-key");
        first.setNodeType("generic");
        nodeRepository.saveAndFlush(first);

        Node second = new Node();
        second.setWorkflowVersion(version);
        second.setNodeKey("duplicated-key");
        second.setNodeType("generic");

        assertThatThrownBy(() -> nodeRepository.saveAndFlush(second))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
