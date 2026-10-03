"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { deleteWorkflow, type WorkflowResponse } from "@/lib/api/endpoints";
import { isApiError, toFriendlyError } from "@/lib/api/errors";

export interface DeleteWorkflowDialogProps {
  /** Workflow alvo da exclusão (o pai só monta o diálogo quando há alvo). */
  workflow: WorkflowResponse;
  onClose: () => void;
  /** 204: excluído. */
  onDeleted: (workflow: WorkflowResponse) => void;
  /** 404: o recurso sumiu do servidor — quem chama recarrega a visão. */
  onNotFound: (workflow: WorkflowResponse) => void;
}

/**
 * Confirmação de exclusão de workflow (sem `window.confirm()`).
 *
 * Montado APENAS quando há alvo e o diálogo deve aparecer: o estado nasce limpo
 * na montagem, sem efeito de reset.
 *
 * Códigos tratados:
 *  - 204 -> sucesso (`onDeleted`);
 *  - 409 -> workflow com execuções: mensagem específica, diálogo continua aberto;
 *  - 404 -> já não existe (`onNotFound`), sem vazar se ele pertence a outra conta;
 *  - demais -> mensagem amigável via `toFriendlyError`.
 */
export function DeleteWorkflowDialog({
  workflow,
  onClose,
  onDeleted,
  onNotFound,
}: DeleteWorkflowDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    if (submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      await deleteWorkflow(workflow.id);
      onDeleted(workflow);
      // `submitting` permanece true: quem chama fecha o diálogo.
    } catch (cause) {
      if (isApiError(cause) && cause.status === 404) {
        setSubmitting(false);
        onNotFound(workflow);
        return;
      }
      setError(
        isApiError(cause) && cause.status === 409
          ? "Este workflow possui execuções e não pode ser excluído."
          : toFriendlyError(cause),
      );
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      onClose={onClose}
      busy={submitting}
      title="Excluir workflow"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? "Excluindo…" : "Excluir"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-sm leading-6 text-error"
          >
            {error}
          </p>
        ) : null}
        <p className="text-sm leading-6 text-foreground-secondary">
          O workflow{" "}
          <span className="font-medium break-words text-foreground">“{workflow.name}”</span> será
          excluído permanentemente. Esta ação não pode ser desfeita.
        </p>
      </div>
    </Dialog>
  );
}
