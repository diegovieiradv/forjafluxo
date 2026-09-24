-- ============================================================================
-- V2 — password_hash em users (autenticação real)
--
-- Propósito: a etapa de autenticação (Bearer JWT + BCrypt) exige que a senha
-- seja persistida como hash BCrypt. A tabela users criada na V1 foi definida
-- SEM coluna de senha ("estrutura mínima p/ futura auth") e estava VAZIA
-- (count=0), então o ADD COLUMN NOT NULL é seguro e não exige backfill.
-- VARCHAR(60) corresponde ao tamanho fixo de um hash BCrypt (60 caracteres).
-- O hash NUNCA é exposto em respostas da API nem em logs.
-- Esta migration NÃO altera a V1; Flyway aplica incrementalmente em banco já
-- migrado. Compatível com PostgreSQL 17; Hibernate apenas valida (ddl-auto).
-- ============================================================================

ALTER TABLE users
ADD COLUMN password_hash VARCHAR(60) NOT NULL;

COMMENT ON COLUMN users.password_hash IS 'Hash BCrypt da senha. Nunca exposto em respostas ou logs.';
