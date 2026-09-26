package com.flowforge.workflow;

/**
 * Publicar uma versão que já está ACTIVE (o único estado "publicado" do ciclo
 * {@code DRAFT → ACTIVE}) → 409.
 *
 * <p>A API não expõe nenhuma transição de volta para DRAFT nem edição de
 * versão: publicar duas vezes é um conflito, não uma atualização idempotente.
 *
 * <p>Mensagem genérica fixa — nunca interpolar IDs, status internos ou detalhes
 * do banco (o corpo da resposta não pode vazar internals).
 */
public class WorkflowVersionAlreadyPublishedException extends RuntimeException {

    public WorkflowVersionAlreadyPublishedException() {
        super("Workflow version already published");
    }
}
