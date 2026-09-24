package com.flowforge.domain.persistence;

/**
 * Fixtures compartilhados dos testes de persistência do domínio.
 * Estes testes não autenticam — só precisam satisfazer a coluna NOT NULL
 * users.password_hash (V2) com um valor em formato BCrypt.
 */
final class DomainTestFixtures {

    /** Hash BCrypt fictício (formato válido, 60 chars); não corresponde a nenhuma senha real. */
    static final String DEMO_PASSWORD_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

    private DomainTestFixtures() {
    }
}
