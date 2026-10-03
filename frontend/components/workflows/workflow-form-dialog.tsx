"use client";

import { useState, type FormEvent } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { createWorkflow, updateWorkflow, type WorkflowResponse } from "@/lib/api/endpoints";
import { toFriendlyError } from "@/lib/api/errors";

/** Limite do `name` no backend (1..200). */
const NAME_MAX = 200;

export interface WorkflowFormDialogProps {
  /** Workflow em edição; `null` = modo criação. */
  workflow: WorkflowResponse | null;
  onClose: () => void;
  /** Chamado após sucesso, com o recurso salvo e o modo usado. */
  onSaved: (workflow: WorkflowResponse, mode: "create" | "update") => void;
}

/**
 * Dialog de criação/edição de workflow.
 *
 * Montado APENAS enquanto está aberto (o pai renderiza condicionalmente), então
 * o estado nasce zerado/pré-preenchido na montagem — sem efeito de reset.
 *
 * Envia APENAS `{ name, description? }` — `status`, `userId` e `version` são
 * derivados do servidor e nunca saem daqui (o payload é filtrado também em
 * `lib/api/endpoints.ts`). Descrição vazia vira `undefined`, ou seja, é
 * omitida do corpo e o backend a grava como `null`.
 */
export function WorkflowFormDialog({ workflow, onClose, onSaved }: WorkflowFormDialogProps) {
  const [name, setName] = useState(workflow?.name ?? "");
  const [description, setDescription] = useState(workflow?.description ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Prevenção de double-submit: enquanto estiver enviando, ignora o evento.
    if (submitting) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError("Informe o nome do workflow.");
      setFormError(null);
      return;
    }
    if (trimmedName.length > NAME_MAX) {
      setNameError(`O nome deve ter no máximo ${NAME_MAX} caracteres.`);
      setFormError(null);
      return;
    }

    setNameError(null);
    setFormError(null);
    setSubmitting(true);

    const payload = {
      name: trimmedName,
      description: description.trim() || undefined,
    };

    try {
      const saved = workflow
        ? await updateWorkflow(workflow.id, payload)
        : await createWorkflow(payload);
      onSaved(saved, workflow ? "update" : "create");
      // `submitting` permanece true: o pai fecha o diálogo em seguida.
    } catch (cause) {
      // 400 -> mensagem do backend; 401 -> o handler global já encerra a sessão.
      setFormError(toFriendlyError(cause));
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      onClose={onClose}
      busy={submitting}
      title={workflow ? "Editar workflow" : "Criar workflow"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form="workflow-form" disabled={submitting} aria-busy={submitting}>
            {submitting
              ? "Salvando…"
              : workflow
                ? "Salvar alterações"
                : "Criar workflow"}
          </Button>
        </>
      }
    >
      <form id="workflow-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {formError ? (
          <p
            role="alert"
            className="rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-sm leading-6 text-error"
          >
            {formError}
          </p>
        ) : null}

        <AuthField
          id="workflow-name"
          label="Nome"
          value={name}
          error={nameError}
          hint={`De 1 a ${NAME_MAX} caracteres.`}
          placeholder="Ex.: Cadastro de lead"
          autoComplete="off"
          disabled={submitting}
          onChange={(event) => setName(event.target.value)}
        />

        <div className="flex flex-col gap-2">
          <label htmlFor="workflow-description" className="text-sm font-medium text-foreground">
            Descrição
          </label>
          <textarea
            id="workflow-description"
            rows={4}
            value={description}
            disabled={submitting}
            placeholder="O que este workflow faz?"
            aria-describedby="workflow-description-hint"
            onChange={(event) => setDescription(event.target.value)}
            className={[
              "w-full rounded-lg border bg-surface-raised px-3 py-2 text-sm text-foreground",
              "placeholder:text-foreground-muted transition-colors",
              "border-border focus:border-accent",
              "disabled:cursor-not-allowed disabled:opacity-70",
            ].join(" ")}
          />
          <p id="workflow-description-hint" className="text-xs leading-5 text-foreground-muted">
            Opcional.
          </p>
        </div>
      </form>
    </Dialog>
  );
}
