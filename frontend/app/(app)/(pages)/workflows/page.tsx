"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, Workflow } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteWorkflowDialog } from "@/components/workflows/delete-workflow-dialog";
import { WorkflowFormDialog } from "@/components/workflows/workflow-form-dialog";
import { WorkflowStatusBadge } from "@/components/workflows/workflow-status-badge";
import { listWorkflows, type Page, type WorkflowResponse } from "@/lib/api/endpoints";
import { toFriendlyError } from "@/lib/api/errors";
import { formatIsoToPtBr } from "@/lib/utils/date";

/** Tamanho de página fixo (default do backend, máx. 100). */
const PAGE_SIZE = 20;

/** AbortError não é falha de API: o fetch foi cancelado no cleanup. */
function isAbortError(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    (cause as { name?: unknown }).name === "AbortError"
  );
}

interface FormDialogState {
  open: boolean;
  workflow: WorkflowResponse | null;
}

/**
 * Lista paginada dos workflows do usuário.
 *
 * Client Component por completo: o token só existe no browser. Toda chamada
 * passa por `lib/api/endpoints.ts` — nenhum `fetch` direto nesta tela.
 */
export default function WorkflowsPage() {
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<Page<WorkflowResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formDialog, setFormDialog] = useState<FormDialogState>({
    open: false,
    workflow: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<WorkflowResponse | null>(null);

  // Busca da página corrente; abortada no cleanup (troca de página/desmontagem).
  // Sem setState síncrono no corpo: quem dispara (reload/goToPage) já marca o
  // carregamento no handler; os callbacks abaixo são assíncronos.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listWorkflows(page, PAGE_SIZE, controller.signal).then(
      (result) => {
        if (!active) return;
        // Cursor além do fim (ex.: excluir o último item da última página):
        // volta uma página em vez de travar num conteúdo vazio.
        if (result.content.length === 0 && result.totalElements > 0 && page > 0) {
          setPage(page - 1);
          return;
        }
        setData(result);
        setLoading(false);
      },
      (cause) => {
        if (!active || isAbortError(cause)) return;
        setLoadError(toFriendlyError(cause));
        setLoading(false);
      },
    );

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, reloadKey]);

  /** Refaz a busca da página corrente (retry ou pós-mutação). */
  const reload = () => {
    setLoadError(null);
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  /** Troca de página: limpa erro e marca o carregamento antes de buscar. */
  const goToPage = (updatePage: (current: number) => number) => {
    setLoadError(null);
    setLoading(true);
    setPage(updatePage);
  };

  const openCreate = () => {
    setNotice(null);
    setFormDialog({ open: true, workflow: null });
  };

  const openEdit = (workflow: WorkflowResponse) => {
    setNotice(null);
    setFormDialog({ open: true, workflow });
  };

  const openDelete = (workflow: WorkflowResponse) => {
    setNotice(null);
    setDeleteTarget(workflow);
  };

  const handleSaved = (_workflow: WorkflowResponse, mode: "create" | "update") => {
    setFormDialog({ open: false, workflow: null });
    setNotice(
      mode === "create" ? "Workflow criado com sucesso." : "Workflow atualizado com sucesso.",
    );
    reload();
  };

  const handleDeleted = () => {
    setDeleteTarget(null);
    setNotice("Workflow excluído com sucesso.");
    reload();
  };

  const handleNotFound = () => {
    setDeleteTarget(null);
    setNotice("Workflow não encontrado. A lista foi atualizada.");
    reload();
  };

  const totalCount = data?.totalElements ?? 0;
  const totalLabel = `${totalCount} ${totalCount === 1 ? "workflow" : "workflows"}`;

  return (
    <>
      <PageHeader
        title="Workflows"
        description="Crie e organize seus fluxos de automação."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Criar workflow
          </Button>
        }
      />

      {notice ? (
        <p
          role="status"
          className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm leading-6 text-success"
        >
          {notice}
        </p>
      ) : null}

      {loadError ? (
        <Card className="flex flex-col items-center justify-center gap-4 p-8 md:p-12">
          <p
            role="alert"
            className="max-w-prose rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-center text-sm leading-6 text-error"
          >
            {loadError}
          </p>
          <Button variant="secondary" onClick={reload}>
            Tentar novamente
          </Button>
        </Card>
      ) : data === null ? (
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3"
        >
          <span
            aria-hidden="true"
            className="h-6 w-6 rounded-full border-2 border-border border-t-accent"
          />
          <p className="text-sm text-foreground-secondary">Carregando workflows…</p>
        </div>
      ) : data.content.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-6 p-8 md:p-12">
          <EmptyState
            icon={<Workflow aria-hidden="true" className="h-6 w-6" />}
            title="Nenhum workflow ainda"
            description="Você ainda não criou nenhum workflow. Crie o primeiro para começar a organizar seus fluxos de automação."
          />
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Criar workflow
          </Button>
        </Card>
      ) : (
        <section aria-busy={loading} className="flex flex-col gap-4">
          <ul className="flex flex-col gap-3">
            {data.content.map((workflow) => (
              <li key={workflow.id}>
                <Card className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:gap-6">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-semibold text-foreground">
                        {workflow.name}
                      </h2>
                      <WorkflowStatusBadge status={workflow.status} />
                    </div>
                    <p
                      className="truncate text-sm text-foreground-secondary"
                      title={workflow.description ?? undefined}
                    >
                      {workflow.description ?? "Sem descrição."}
                    </p>
                    <p className="text-xs text-foreground-muted">
                      Atualizado em {formatIsoToPtBr(workflow.updatedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link
                      href={`/workflows/${workflow.id}`}
                      aria-label={`Ver detalhes de ${workflow.name}`}
                      className={buttonVariants("secondary", "sm")}
                    >
                      Ver detalhes
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Editar ${workflow.name}`}
                      onClick={() => openEdit(workflow)}
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                      Editar
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      aria-label={`Excluir ${workflow.name}`}
                      onClick={() => openDelete(workflow)}
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                      Excluir
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <nav
            aria-label="Paginação de workflows"
            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-foreground-secondary">
              {totalLabel} · Página {data.number + 1} de {Math.max(data.totalPages, 1)}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={loading || data.number <= 0}
                onClick={() => goToPage((current) => current - 1)}
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                Anterior
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={loading || data.number >= data.totalPages - 1}
                onClick={() => goToPage((current) => current + 1)}
              >
                Próxima
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </Button>
            </div>
          </nav>
        </section>
      )}

      {/* Montagem condicional: aberto = componente vivo (estado nasce limpo). */}
      {formDialog.open ? (
        <WorkflowFormDialog
          key={formDialog.workflow?.id ?? "create"}
          workflow={formDialog.workflow}
          onClose={() => setFormDialog({ open: false, workflow: null })}
          onSaved={handleSaved}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteWorkflowDialog
          key={deleteTarget.id}
          workflow={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
          onNotFound={handleNotFound}
        />
      ) : null}
    </>
  );
}
