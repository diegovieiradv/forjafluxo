"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Workflow } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { WorkflowFormDialog } from "@/components/workflows/workflow-form-dialog";
import { WorkflowStatusBadge } from "@/components/workflows/workflow-status-badge";
import { listWorkflows, type Page, type WorkflowResponse } from "@/lib/api/endpoints";
import { toFriendlyError } from "@/lib/api/errors";
import { formatIsoToPtBr } from "@/lib/utils/date";

/**
 * Prévia curta do dashboard. A listagem completa (com paginação) continua em
 * `/workflows`. `totalElements` do payload é o total global do usuário e
 * independe deste tamanho de página — nunca é derivado de `content.length`.
 */
const PREVIEW_SIZE = 5;

/** AbortError não é falha de API: o fetch foi cancelado no cleanup. */
function isAbortError(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    (cause as { name?: unknown }).name === "AbortError"
  );
}

/**
 * Visão geral com dados reais da API.
 *
 * Client Component por completo: o token só existe no browser. Toda chamada
 * passa por `lib/api/endpoints.ts` — nenhum `fetch` direto nesta tela. Sem
 * métricas agregadas: o backend não expõe contagens por status nem execuções
 * neste contrato, então o dashboard mostra apenas o total real (`totalElements`)
 * e a primeira página de workflows.
 *
 * Ordenação: `WorkflowController.LIST_SORT` fixa `updatedAt DESC, id ASC` em
 * toda listagem (sort do cliente é ignorado), então a primeira página é
 * realmente a mais recente por última atualização.
 */
export default function DashboardPage() {
  const [data, setData] = useState<Page<WorkflowResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  // Busca inicial/retry; abortada no cleanup. Sem setState síncrono no corpo:
  // quem dispara (reload) já marca o carregamento no handler.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listWorkflows(0, PREVIEW_SIZE, controller.signal).then(
      (result) => {
        if (!active) return;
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
  }, [reloadKey]);

  /** Refaz a busca (retry ou pós-mutação). */
  const reload = () => {
    setLoadError(null);
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const openCreate = () => {
    setNotice(null);
    setFormOpen(true);
  };

  // O diálogo é sempre montado em modo criação aqui (`workflow={null}`),
  // então o aviso pós-salvamento é sempre o de criação.
  const handleSaved = () => {
    setFormOpen(false);
    setNotice("Workflow criado com sucesso.");
    reload();
  };

  const total = data?.totalElements ?? 0;
  const totalLabel =
    total === 0
      ? "Nenhum workflow cadastrado"
      : total === 1
        ? "1 workflow cadastrado"
        : `${total} workflows cadastrados`;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Visão geral das suas automações."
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
          <p className="text-sm text-foreground-secondary">Carregando dashboard…</p>
        </div>
      ) : (
        <div aria-busy={loading} className="flex flex-col gap-6">
          {/* Total real: sempre `totalElements` do payload paginado. */}
          <Card className="flex flex-col gap-4 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-widest text-foreground-muted">
                  Total de workflows
                </p>
                <p className="mt-2 text-3xl font-semibold leading-none text-foreground">{total}</p>
                <p className="mt-2 text-sm text-foreground-secondary">{totalLabel}</p>
              </div>
              <Link href="/workflows" className={buttonVariants("secondary", "sm")}>
                Ver todos os workflows
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </Card>

          {data.content.length === 0 ? (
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
            <section
              aria-labelledby="dashboard-recentes"
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1">
                <h2 id="dashboard-recentes" className="text-lg font-semibold text-foreground">
                  Workflows recentes
                </h2>
                <p className="text-sm text-foreground-secondary">
                  Ordenados pela última atualização. Exibindo {data.content.length} de {total}.
                </p>
              </div>

              <ul className="flex flex-col gap-3">
                {data.content.map((workflow) => (
                  <li key={workflow.id}>
                    <Card className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:gap-6">
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-foreground">
                            {workflow.name}
                          </h3>
                          <WorkflowStatusBadge status={workflow.status} />
                        </div>
                        {workflow.description ? (
                          <p
                            className="truncate text-sm text-foreground-secondary"
                            title={workflow.description}
                          >
                            {workflow.description}
                          </p>
                        ) : null}
                        <p className="text-xs text-foreground-muted">
                          Atualizado em {formatIsoToPtBr(workflow.updatedAt)}
                        </p>
                      </div>

                      <div className="shrink-0">
                        <Link
                          href={`/workflows/${workflow.id}`}
                          aria-label={`Ver detalhes de ${workflow.name}`}
                          className={buttonVariants("secondary", "sm")}
                        >
                          Ver detalhes
                        </Link>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* Montagem condicional: aberto = componente vivo (estado nasce limpo). */}
      {formOpen ? (
        <WorkflowFormDialog
          key="create"
          workflow={null}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  );
}
