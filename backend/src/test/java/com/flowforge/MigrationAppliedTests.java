package com.flowforge;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
class MigrationAppliedTests {

    private static final List<String> EXPECTED_TABLES = List.of(
            "users",
            "workflows",
            "workflow_versions",
            "nodes",
            "connections",
            "credentials",
            "executions",
            "node_executions");

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void flywayHistoryRecordsVersionOneAsSuccessful() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT version, description, success FROM flyway_schema_history WHERE version = '1'");

        assertThat(rows).hasSize(1);
        Map<String, Object> row = rows.get(0);
        assertThat(row.get("version")).asString().isEqualTo("1");
        // Flyway grava o description com espaços ("create initial schema");
        // normaliza para comparar com o nome do arquivo da migration.
        assertThat(row.get("description").toString().replace(' ', '_'))
                .contains("create_initial_schema");
        assertThat(row.get("success")).isEqualTo(Boolean.TRUE);
    }

    @Test
    void flywayHistoryRecordsVersionTwoAsSuccessful() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT version, description, success FROM flyway_schema_history WHERE version = '2'");

        assertThat(rows).hasSize(1);
        Map<String, Object> row = rows.get(0);
        assertThat(row.get("version")).asString().isEqualTo("2");
        assertThat(row.get("description").toString().replace(' ', '_'))
                .contains("add_password_hash_to_users");
        assertThat(row.get("success")).isEqualTo(Boolean.TRUE);
    }

    @Test
    void usersPasswordHashColumnExistsAndIsNotNull() {
        List<Map<String, Object>> columns = jdbcTemplate.queryForList(
                "SELECT data_type, is_nullable FROM information_schema.columns "
                        + "WHERE table_schema = 'public' AND table_name = 'users' "
                        + "AND column_name = 'password_hash'");

        assertThat(columns).hasSize(1);
        assertThat(columns.get(0).get("data_type")).isEqualTo("character varying");
        assertThat(columns.get(0).get("is_nullable")).asString().isEqualTo("NO");
    }

    @Test
    void allEightDomainTablesExist() {
        List<String> tables = jdbcTemplate.queryForList(
                "SELECT table_name FROM information_schema.tables "
                        + "WHERE table_schema = 'public' AND table_name IN "
                        + "('users','workflows','workflow_versions','nodes',"
                        + "'connections','credentials','executions','node_executions')",
                String.class);

        assertThat(tables).containsExactlyInAnyOrderElementsOf(EXPECTED_TABLES);
    }

    @Test
    void nodesConfigColumnIsJsonb() {
        String dataType = jdbcTemplate.queryForObject(
                "SELECT data_type FROM information_schema.columns "
                        + "WHERE table_schema = 'public' AND table_name = 'nodes' AND column_name = 'config'",
                String.class);

        assertThat(dataType).isEqualTo("jsonb");
    }
}
