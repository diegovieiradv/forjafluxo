package com.flowforge.workflow;

/**
 * Gravar o grafo de uma versão que não está mais em {@code DRAFT}
 * (ACTIVE/ARCHIVED é histórico congelado) → 409.
 *
 * <p>Análogo, no save do grafo, de {@link WorkflowVersionAlreadyPublishedException}
 * no publish: o conflito é de ESTADO da versão (ela mudou desde que o editor a
 * abriu), não de sintaxe do corpo — por isso 409 e não 400.
 *
 * <p>Mensagem genérica fixa — nunca interpolar IDs, status internos ou detalhes
 * do banco (o corpo da resposta não pode vazar internals).
 */
public class WorkflowVersionNotEditableException extends RuntimeException {

    public WorkflowVersionNotEditableException() {
        super("Workflow version is not editable");
    }
}
