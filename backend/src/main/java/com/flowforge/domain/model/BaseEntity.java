package com.flowforge.domain.model;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

/**
 * Superclasse mapeada: id UUID atribuído pela aplicação (sem @GeneratedValue;
 * o banco também aceita DEFAULT gen_random_uuid()) e timestamps created_at/updated_at.
 */
@MappedSuperclass
public abstract class BaseEntity {

    @Id
    protected UUID id;

    @Column(nullable = false)
    protected Instant createdAt;

    @Column(nullable = false)
    protected Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    /**
     * Permite à aplicação fixar o id antes do persist (ids atribuídos, não gerados).
     *
     * <p>{@code protected}: acessível só dentro do pacote/domínio. Código de
     * OUTRO pacote (ex.: {@code com.flowforge.workflow}) usa os overrides
     * públicos {@code assignId} de {@link Node}/{@link Connection}, que escrevem
     * o mesmo campo protegido — este método não é o hook cross-package.
     */
    protected void setId(UUID id) {
        this.id = id;
    }

    public UUID getId() {
        return id;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    /** Igualdade somente por id; id null nunca é igual a outra instância. */
    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }
        BaseEntity that = (BaseEntity) o;
        return id != null && id.equals(that.id);
    }

    @Override
    public int hashCode() {
        return id != null ? id.hashCode() : System.identityHashCode(this);
    }

    /** Apenas classe + id — sem relações, sem secret, sem JSON. */
    @Override
    public String toString() {
        return getClass().getSimpleName() + "{id=" + id + "}";
    }
}
