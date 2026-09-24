-- ============================================================================
-- V1 — Schema inicial do FlowForge
--
-- Fonte de verdade do schema: Flyway (Hibernate apenas valida; nunca cria/altera).
-- Schema inicial do domínio planejado: usuários, workflows, versões, nodes,
-- connections, credenciais e execuções.
-- Convenções: PKs UUID (gen_random_uuid()); timestamps TIMESTAMPTZ com
-- created_at/updated_at; comentários SQL em português.
-- Esta etapa define APENAS o schema SQL — sem entidades Java/repositorios
-- (camada de domínio vem em etapa posterior).
-- Compatível com PostgreSQL 17, executável em banco vazio.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- users — estrutura mínima para futura auth/propriedade (sem auth nesta etapa)
-- ---------------------------------------------------------------------------
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL UNIQUE,
    display_name VARCHAR(100) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE users IS 'Usuários do FlowForge; estrutura mínima p/ futura auth e propriedade de workflows.';
COMMENT ON COLUMN users.email IS 'E-mail único do usuário (formato RFC máx. 320 chars).';
COMMENT ON COLUMN users.display_name IS 'Nome de exibição opcional do usuário.';

-- ---------------------------------------------------------------------------
-- workflows — container de um fluxo pertencente a um usuário
-- ---------------------------------------------------------------------------
CREATE TABLE workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    name VARCHAR(200) NOT NULL,
    description TEXT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE workflows IS 'Workflows (fluxos) pertencentes a usuários.';
COMMENT ON COLUMN workflows.user_id IS 'Dono do workflow; ON DELETE RESTRICT protege o vínculo.';
COMMENT ON COLUMN workflows.name IS 'Nome exibível do workflow.';
COMMENT ON COLUMN workflows.description IS 'Descrição longa opcional.';
COMMENT ON COLUMN workflows.status IS 'Status do workflow (ex.: DRAFT); SEM CHECK de propósito — regras de negócio de estados ficam na aplicação.';

CREATE INDEX idx_workflows_user_id ON workflows(user_id);

-- ---------------------------------------------------------------------------
-- workflow_versions — snapshots imutáveis de um workflow (ativação futura)
-- ---------------------------------------------------------------------------
CREATE TABLE workflow_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workflow_id, version_number)
);

COMMENT ON TABLE workflow_versions IS 'Versões (snapshots) de um workflow; UNIQUE (workflow_id, version_number).';
COMMENT ON COLUMN workflow_versions.workflow_id IS 'Workflow pai; cascade apaga versões junto.';
COMMENT ON COLUMN workflow_versions.version_number IS 'Número sequencial da versão dentro do workflow.';
COMMENT ON COLUMN workflow_versions.status IS 'Estado da versão (ex.: DRAFT); SEM CHECK — ativação/publicação será regra de negócio futura.';

-- ---------------------------------------------------------------------------
-- nodes — nós de uma versão de workflow (tipo genérico, config flexível)
-- ---------------------------------------------------------------------------
CREATE TABLE nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_version_id UUID NOT NULL REFERENCES workflow_versions(id) ON DELETE CASCADE,
    node_key VARCHAR(100) NOT NULL,
    node_type VARCHAR(100) NOT NULL,
    position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
    position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
    config JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workflow_version_id, node_key),
    UNIQUE (workflow_version_id, id)
);

COMMENT ON TABLE nodes IS 'Nós do grafo de uma versão de workflow; UNIQUE (workflow_version_id, id) sustenta FKs compostas de connections.';
COMMENT ON COLUMN nodes.workflow_version_id IS 'Versão dona do node; cascade apaga nodes com a versão.';
COMMENT ON COLUMN nodes.node_key IS 'Identificador lógico único do node dentro da versão.';
COMMENT ON COLUMN nodes.node_type IS 'Tipo genérico do node; nenhum tipo concreto definido nesta etapa.';
COMMENT ON COLUMN nodes.position_x IS 'Posição X no canvas (layout visual).';
COMMENT ON COLUMN nodes.position_y IS 'Posição Y no canvas (layout visual).';
COMMENT ON COLUMN nodes.config IS 'Configuração flexível do node em JSONB (shape definido pela aplicação).';

CREATE INDEX idx_nodes_workflow_version_id ON nodes(workflow_version_id);

-- ---------------------------------------------------------------------------
-- connections — arestas do grafo; FKs compostas garantem mesma versão
-- ---------------------------------------------------------------------------
CREATE TABLE connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_version_id UUID NOT NULL,
    source_node_id UUID NOT NULL,
    target_node_id UUID NOT NULL,
    source_handle VARCHAR(100) NULL,
    target_handle VARCHAR(100) NULL,
    metadata JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_connections_source
        FOREIGN KEY (workflow_version_id, source_node_id)
        REFERENCES nodes(workflow_version_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_connections_target
        FOREIGN KEY (workflow_version_id, target_node_id)
        REFERENCES nodes(workflow_version_id, id) ON DELETE CASCADE,
    CONSTRAINT chk_connections_no_self_loop CHECK (source_node_id <> target_node_id)
);

COMMENT ON TABLE connections IS 'Arestas entre nodes; FKs compostas (versão+node) garantem origem/destino na mesma versão.';
COMMENT ON COLUMN connections.workflow_version_id IS 'Versão do grafo à qual a conexão pertence.';
COMMENT ON COLUMN connections.source_node_id IS 'Node de origem; FK composta p/ (workflow_version_id, id) em nodes.';
COMMENT ON COLUMN connections.target_node_id IS 'Node de destino; FK composta p/ (workflow_version_id, id) em nodes.';
COMMENT ON COLUMN connections.source_handle IS 'Handle/porta de origem opcional (multi-saída).';
COMMENT ON COLUMN connections.target_handle IS 'Handle/porta de destino opcional (multi-entrada).';
COMMENT ON COLUMN connections.metadata IS 'Metadados opcionais da conexão em JSONB.';

CREATE INDEX idx_connections_workflow_version_id ON connections(workflow_version_id);
CREATE INDEX idx_connections_source_node_id ON connections(source_node_id);
CREATE INDEX idx_connections_target_node_id ON connections(target_node_id);

-- ---------------------------------------------------------------------------
-- credentials — estrutura mínima; SEM criptografia funcional nesta etapa
-- ---------------------------------------------------------------------------
CREATE TABLE credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    type VARCHAR(100) NOT NULL,
    secret BYTEA NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE credentials IS 'Credenciais de integração por usuário; estrutura mínima, sem criptografia funcional ainda.';
COMMENT ON COLUMN credentials.user_id IS 'Dono da credencial; cascade apaga junto com o usuário.';
COMMENT ON COLUMN credentials.name IS 'Nome amigável da credencial.';
COMMENT ON COLUMN credentials.type IS 'Tipo genérico da credencial (ex.: api_key, oauth2).';
COMMENT ON COLUMN credentials.secret IS 'Payload reservado: será CRIPTOGRAFADO pela aplicação em etapa posterior; nesta etapa o campo existe apenas como BYTEA vazio.';

CREATE INDEX idx_credentials_user_id ON credentials(user_id);

-- ---------------------------------------------------------------------------
-- executions — execuções de uma versão de workflow (histórico protegido)
-- ---------------------------------------------------------------------------
CREATE TABLE executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_version_id UUID NOT NULL REFERENCES workflow_versions(id) ON DELETE RESTRICT,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING','RUNNING','SUCCESS','FAILED')),
    started_at TIMESTAMPTZ NULL,
    finished_at TIMESTAMPTZ NULL,
    error JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE executions IS 'Execuções de uma versão de workflow; ON DELETE RESTRICT protege o histórico.';
COMMENT ON COLUMN executions.workflow_version_id IS 'Versão executada; RESTRICT impede apagar versão com histórico.';
COMMENT ON COLUMN executions.status IS 'Status da execução (PENDING/RUNNING/SUCCESS/FAILED).';
COMMENT ON COLUMN executions.started_at IS 'Instante de início da execução (NULL = não iniciada).';
COMMENT ON COLUMN executions.finished_at IS 'Instante de término da execução (NULL = em andamento).';
COMMENT ON COLUMN executions.error IS 'Erro controlado da execução em JSONB.';

CREATE INDEX idx_executions_workflow_version_id ON executions(workflow_version_id);

-- ---------------------------------------------------------------------------
-- node_executions — passo individual de cada execução (histórico por node)
-- ---------------------------------------------------------------------------
CREATE TABLE node_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id UUID NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
    node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE RESTRICT,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING','RUNNING','SUCCESS','FAILED')),
    input_data JSONB NULL,
    output_data JSONB NULL,
    error JSONB NULL,
    started_at TIMESTAMPTZ NULL,
    finished_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE node_executions IS 'Execução de um node dentro de uma execução; histórico por node protegido (node_id RESTRICT).';
COMMENT ON COLUMN node_executions.execution_id IS 'Execução pai; cascade apaga passos junto.';
COMMENT ON COLUMN node_executions.node_id IS 'Node executado; RESTRICT não destrói histórico de node accidentalmente.';
COMMENT ON COLUMN node_executions.status IS 'Status do passo (PENDING/RUNNING/SUCCESS/FAILED).';
COMMENT ON COLUMN node_executions.input_data IS 'Entrada do node na execução (JSONB).';
COMMENT ON COLUMN node_executions.output_data IS 'Saída do node na execução (JSONB).';
COMMENT ON COLUMN node_executions.error IS 'Erro controlado do passo em JSONB.';
COMMENT ON COLUMN node_executions.started_at IS 'Início do passo (NULL = não iniciado).';
COMMENT ON COLUMN node_executions.finished_at IS 'Fim do passo (NULL = em andamento).';

CREATE INDEX idx_node_executions_execution_id ON node_executions(execution_id);
CREATE INDEX idx_node_executions_node_id ON node_executions(node_id);
