package com.flowforge.workflow;

/**
 * Conflito de numeração de versão: a defesa final {@code UNIQUE (workflow_id,
 * version_number)} recusou a inserção — 409 em vez de 500.
 *
 * <p>A serialização por lock pessimista no workflow (via
 * {@code WorkflowRepository.findWithLockByIdAndUser_Id}) torna este caminho
 * raro; a violação é apenas o fallback defensivo. A transação é encerrada sem
 * repetir o INSERT — no Postgres ela já está abortada.
 *
 * <p>Mensagem genérica fixa — sem SQL, sem nome de tabela, sem IDs.
 */
public class WorkflowVersionConflictException extends RuntimeException {

    public WorkflowVersionConflictException() {
        super("Workflow version conflict");
    }
}
