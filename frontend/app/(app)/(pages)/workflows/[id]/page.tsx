"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Blocks, Pencil, SearchX, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteWorkflowDialog } from "@/components/workflows/delete-workflow-dialog";
import { WorkflowFormDialog } from "@/components/workflows/workflow-form-dialog";
import { WorkflowStatusBadge } from "@/components/workflows/workflow-status-badge";
import { getWorkflow, type WorkflowResponse } from "@/lib/api/endpoints";
import { isApiError, toFriendlyError } from "@/lib/api/errors";
import { formatIsoToPtBr } from "@/lib/utils/date";

/** AbortError não é falha de API: o fetch foi cancelado no cleanup. */
function isAbortError(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    (cause as { name?: unknown }).name === "AbortError"
  );
}

interface WorkflowDetailPageProps {
  /** Rota dinâmica: `params` é Promise no Next 16; `use()` a resolve no cliente. */
  params: Promise<{ id: string }>;
}

/**
 * Detalhe de um workflow (client component: o token só existe no browser).
 * 404 do backend é uniforme (inclusive para recurso de outro usuário) e é
 * exibido como "não encontrado", sem afirmar nada sobre existência/posse.
 */
export default function WorkflowDetailPage({ params }: WorkflowDetailPageProps) {
  const { id } = use(params);
  // `key` força a remontagem ao trocar de id: todo estado volta ao inicial
  // sem precisar de reset síncrono dentro de `useEffect`.
  return <WorkflowDetailView key={id} id={id} />;
}

function WorkflowDetailView({ id }: { id: string }) {
  const router = useRouter();

  const [workflow, setWorkflow] = useState<WorkflowResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Busca inicial/retry; abortada no cleanup. Sem setState síncrono no corpo:
  // o retry limpa o erro no handler e os callbacks abaixo são assíncronos.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getWorkflow(id, controller.signal).then(
      (result) => {
        if (active) setWorkflow(result);
      },
      (cause) => {
        if (!active || isAbortError(cause)) return;
        if (isApiError(cause) && cause.status === 404) {
          setNotFound(true);
          return;
        }
        setLoadError(toFriendlyError(cause));
      },
    );

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, reloadKey]);

  const retry = () => {
    setLoadError(null);
    setNotFound(false);
    setReloadKey((key) => key + 1);
  };

  return (
    <>
      <PageHeader
        title={workflow?.name ?? "Workflow"}
        description={
          workflow ? (workflow.description ?? "Sem descrição.") : "Detalhes do workflow."
        }
        actions={
          <>
            <Link href="/workflows" className={buttonVariants("secondary", "sm")}>
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Voltar
            </Link>
            {workflow ? (
              <>
                <Link
                  href={`/workflows/${workflow.id}/editor`}
                  className={buttonVariants("primary", "sm")}
                >
                  <Blocks aria-hidden="true" className="h-4 w-4" />
                  Abrir editor
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNotice(null);
                    setFormOpen(true);
                  }}
                >
                  <Pencil aria-hidden="true" className="h-4 w-4" />
                  Editar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setNotice(null);
                    setDeleteOpen(true);
                  }}
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  Excluir
                </Button>
              </>
            ) : null}
          </>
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

      {workflow ? (
        <Card className="p-6">
          <dl className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <dt className="text-xs font-medium text-foreground-muted">Status</dt>
              <dd>
                <WorkflowStatusBadge status={workflow.status} />
              </dd>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <dt className="text-xs font-medium text-foreground-muted">Criado em</dt>
                <dd className="text-sm text-foreground-secondary">
                  {formatIsoToPtBr(workflow.createdAt)}
                </dd>
              </div>
              <div className="flex flex-col gap-1.5">
                <dt className="text-xs font-medium text-foreground-muted">Atualizado em</dt>
                <dd className="text-sm text-foreground-secondary">
                  {formatIsoToPtBr(workflow.updatedAt)}
                </dd>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <dt className="text-xs font-medium text-foreground-muted">ID</dt>
              <dd className="break-all font-mono text-xs text-foreground-secondary">
                {workflow.id}
              </dd>
            </div>
          </dl>
        </Card>
      ) : notFound ? (
        <Card className="flex flex-col items-center justify-center p-8 md:p-12">
          <EmptyState
            icon={<SearchX aria-hidden="true" className="h-6 w-6" />}
            title="Workflow não encontrado"
            description="Não foi possível encontrar este workflow. Ele pode ter sido excluído ou o endereço está incorreto. Use “Voltar” para retornar à lista."
          />
        </Card>
      ) : loadError ? (
        <Card className="flex flex-col items-center justify-center gap-4 p-8 md:p-12">
          <p
            role="alert"
            className="max-w-prose rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-center text-sm leading-6 text-error"
          >
            {loadError}
          </p>
          <Button variant="secondary" onClick={retry}>
            Tentar novamente
          </Button>
        </Card>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3"
        >
          <span
            aria-hidden="true"
            className="h-6 w-6 rounded-full border-2 border-border border-t-accent"
          />
          <p className="text-sm text-foreground-secondary">Carregando workflow…</p>
        </div>
      )}

      {/* Montagem condicional: aberto = componente vivo (estado nasce limpo). */}
      {workflow && formOpen ? (
        <WorkflowFormDialog
          key={workflow.id}
          workflow={workflow}
          onClose={() => setFormOpen(false)}
          onSaved={(saved) => {
            setWorkflow(saved);
            setFormOpen(false);
            setNotice("Workflow atualizado com sucesso.");
          }}
        />
      ) : null}

      {workflow && deleteOpen ? (
        <DeleteWorkflowDialog
          key={workflow.id}
          workflow={workflow}
          onClose={() => setDeleteOpen(false)}
          onDeleted={() => {
            setDeleteOpen(false);
            // Recurso removido: volta para a lista, que recarrega do zero.
            router.push("/workflows");
          }}
          onNotFound={() => {
            setDeleteOpen(false);
            setWorkflow(null);
            setNotFound(true);
          }}
        />
      ) : null}
    </>
  );
}
