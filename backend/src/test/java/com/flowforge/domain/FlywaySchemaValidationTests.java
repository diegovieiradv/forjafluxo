package com.flowforge.domain;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Documenta que o contexto sobe com spring.jpa.hibernate.ddl-auto=validate:
 * se o mapeamento JPA das 8 entidades divergir do schema Flyway (V1),
 * o Hibernate lança erro aqui e o contexto não carrega.
 */
@SpringBootTest
class FlywaySchemaValidationTests {

    @Test
    void contextLoads() {
        // Contexto carregado com sucesso => Hibernate validate passou contra o schema Flyway.
    }
}
