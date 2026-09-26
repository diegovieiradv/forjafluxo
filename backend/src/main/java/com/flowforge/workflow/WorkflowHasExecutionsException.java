package com.flowforge.workflow;

/**
 * DELETE de um workflow com histórico de execuções: a remoção é recusada pelo
 * banco (FK RESTRICT em executions) e a API responde 409 em vez de 500.
 *
 * <p>Mensagem genérica fixa — nunca interpolar IDs, SQL ou detalhes do banco
 * (o corpo da resposta não pode vazar internals nem confirmar existência).
 */
public class WorkflowHasExecutionsException extends RuntimeException {

    public WorkflowHasExecutionsException() {
        super("Workflow has executions and cannot be deleted");
    }
}
