"use client";

import { use, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { SearchX } from "lucide-react";
// Ordem das folhas importa: as duas entram neste mesmo módulo, e a de ajustes
// precisa vir depois do `style.css` da lib para vencer o empate de especificidade.
import "@xyflow/react/dist/style.css";
import "@/components/editor/editor-flow.css";
import { EditorHeader } from "@/components/editor/editor-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getWorkflow, type WorkflowResponse } from "@/lib/api/endpoints";
import { isApiError, toFriendlyError } from "@/lib/api/errors";

// Canvas orientado ao DOM: montado só no browser (`ssr: false` exige client
// component, por isso o dynamic fica nesta página e não num Server Component).
const EditorWorkspace = dynamic(
  () => import("@/components/editor/editor-workspace").then((m) => m.EditorWorkspace),
  { ssr: false },
);

/** AbortError não é falha de API: o fetch foi cancelado no cleanup. */
function isAbortError(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    (cause as { name?: unknown }).name === "AbortError"
  );
}

interface EditorPageProps {
  /** Rota dinâmica: `params` é Promise no Next 16; `use()` a resolve no cliente. */
  params: Promise<{ id: string }>;
}

/**
 * Editor de workflow (client component: o token só existe no browser).
 *
 * 404 do backend é uniforme (inclusive para recurso de outro usuário) e é
 * exibido como "não encontrado", sem afirmar nada sobre existência/posse.
 */
export default function EditorPage({ params }: EditorPageProps) {
  const { id } = use(params);
  // `key` força a remontagem ao trocar de id: todo estado volta ao inicial.
  return <EditorView key={id} id={id} />;
}

function EditorView({ id }: { id: string }) {
  const [workflow, setWorkflow] = useState<WorkflowResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [propertiesOpen, setPropertiesOpen] = useState(false);

  // Os dois drawers disputam o mesmo espaço abaixo de `lg`, então abrir um
  // fecha o outro — feitos fora do updater para não depender do estado prévio.
  const handleToggleLibrary = () => {
    setPropertiesOpen(false);
    setLibraryOpen((open) => !open);
  };

  const handleToggleProperties = () => {
    setLibraryOpen(false);
    setPropertiesOpen((open) => !open);
  };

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

  let description = "Carregando workflow…";
  if (loadError) description = "Não foi possível carregar o workflow.";
  else if (notFound) description = "Workflow não encontrado.";
  else if (workflow) description = workflow.description ?? "Sem descrição.";

  return (
    <div className="flex h-[calc(100dvh_-_4rem)] min-h-0 flex-col gap-4 overflow-hidden px-4 py-4 md:px-6 md:py-6">
      <EditorHeader
        title={workflow?.name ?? "Editor"}
        description={description}
        backHref={workflow ? `/workflows/${workflow.id}` : "/workflows"}
        showLibraryToggle={Boolean(workflow)}
        libraryOpen={libraryOpen}
        onToggleLibrary={handleToggleLibrary}
        showPropertiesToggle={Boolean(workflow)}
        propertiesOpen={propertiesOpen}
        onToggleProperties={handleToggleProperties}
      />

      {workflow ? (
        <EditorWorkspace
          libraryOpen={libraryOpen}
          onCloseLibrary={() => setLibraryOpen(false)}
          propertiesOpen={propertiesOpen}
          onCloseProperties={() => setPropertiesOpen(false)}
        />
      ) : notFound ? (
        <Card className="flex flex-1 flex-col items-center justify-center p-8 md:p-12">
          <EmptyState
            icon={<SearchX aria-hidden="true" className="h-6 w-6" />}
            title="Workflow não encontrado"
            description="Não foi possível encontrar este workflow. Ele pode ter sido excluído ou o endereço está incorreto. Use “Voltar” para retornar à lista."
          />
        </Card>
      ) : loadError ? (
        <Card className="flex flex-1 flex-col items-center justify-center gap-4 p-8 md:p-12">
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
          className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-3"
        >
          <span
            aria-hidden="true"
            className="h-6 w-6 rounded-full border-2 border-border border-t-accent"
          />
          <p className="text-sm text-foreground-secondary">Carregando workflow…</p>
        </div>
      )}
    </div>
  );
}
