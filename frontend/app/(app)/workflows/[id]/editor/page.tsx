"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { SearchX } from "lucide-react";
// Ordem das folhas importa: as duas entram neste mesmo módulo, e a de ajustes
// precisa vir depois do `style.css` da lib para vencer o empate de especificidade.
import "@xyflow/react/dist/style.css";
import "@/components/editor/editor-flow.css";
import { EditorHeader } from "@/components/editor/editor-header";
import { deserializeGraph, type DeserializedGraph } from "@/components/editor/graph-persistence";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  createVersion,
  getGraph,
  getWorkflow,
  listVersions,
  type WorkflowResponse,
} from "@/lib/api/endpoints";
import { isApiError, toFriendlyError } from "@/lib/api/errors";
import type { EditorSaveStatus } from "@/components/editor/editor-workspace";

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
  const [versionId, setVersionId] = useState<string | null>(null);
  const [graph, setGraph] = useState<DeserializedGraph | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  // Estado de persistência vindo do workspace; o header do save fica aqui.
  const [saveStatus, setSaveStatus] = useState<EditorSaveStatus>({ dirty: false, saving: false });
  const saveRequestRef = useRef<(() => void) | null>(null);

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

  // Estável entre renders: o workspace só reage a mudanças de dirty/saving.
  const handlePersistenceChange = useCallback((state: EditorSaveStatus) => {
    setSaveStatus(state);
  }, []);

  // Cadeia de carregamento: workflow → última versão DRAFT (ou cria uma) →
  // grafo → desserialização. Cada passo abortável; `active` evita setState
  // tardio depois do cleanup.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let workflowLoaded = false;

    async function loadGraph(): Promise<void> {
      try {
        const loadedWorkflow = await getWorkflow(id, controller.signal);
        if (!active) return;
        workflowLoaded = true;
        setWorkflow(loadedWorkflow);

        // Ordenação fixa do backend (versionNumber DESC): o primeiro é o mais
        // recente. A versão editável é sempre uma DRAFT — sem DRAFT aberto
        // (primeira edição ou só histórico publicado) uma nova é criada.
        const versions = await listVersions(id, 0, 1, controller.signal);
        if (!active) return;
        const latest = versions.content[0];
        const version =
          latest?.status === "DRAFT" ? latest : await createVersion(id, controller.signal);
        if (!active) return;
        setVersionId(version.id);

        const graphData = await getGraph(id, version.id, controller.signal);
        if (!active) return;
        setGraph(deserializeGraph(graphData));
      } catch (cause) {
        if (!active || isAbortError(cause)) return;
        // 404 no workflow = inexistente/outro dono (mensagem uniforme). 404
        // depois do carregamento (versão/grafo) é falha de estado, não "não
        // encontrado" da rota — vira erro com retry.
        if (isApiError(cause) && cause.status === 404 && !workflowLoaded) {
          setNotFound(true);
          return;
        }
        setLoadError(toFriendlyError(cause));
      }
    }

    void loadGraph();

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, reloadKey]);

  const retry = () => {
    setLoadError(null);
    setNotFound(false);
    setWorkflow(null);
    setVersionId(null);
    setGraph(null);
    setSaveStatus({ dirty: false, saving: false });
    setReloadKey((key) => key + 1);
  };

  // O workspace enche a ref com o handler real de save; o botão do header
  // só dispara o que estiver registrado (sem gravação antes do load).
  const handleSaveClick = () => saveRequestRef.current?.();

  let description = "Carregando workflow…";
  if (loadError) {
    description = workflow
      ? "Não foi possível carregar o editor."
      : "Não foi possível carregar o workflow.";
  } else if (notFound) {
    description = "Workflow não encontrado.";
  } else if (graph && workflow) {
    description = workflow.description ?? "Sem descrição.";
  } else if (workflow) {
    description = "Carregando grafo…";
  }

  const editorReady = workflow !== null && versionId !== null && graph !== null;

  return (
    <div className="flex h-[calc(100dvh_-_4rem)] min-h-0 flex-col gap-4 overflow-hidden px-4 py-4 md:px-6 md:py-6">
      <EditorHeader
        title={workflow?.name ?? "Editor"}
        description={description}
        backHref={workflow ? `/workflows/${workflow.id}` : "/workflows"}
        onSave={editorReady ? handleSaveClick : undefined}
        canSave={saveStatus.dirty && !saveStatus.saving}
        saving={saveStatus.saving}
        showLibraryToggle={editorReady}
        libraryOpen={libraryOpen}
        onToggleLibrary={handleToggleLibrary}
        showPropertiesToggle={editorReady}
        propertiesOpen={propertiesOpen}
        onToggleProperties={handleToggleProperties}
      />

      {editorReady && workflow && versionId && graph ? (
        <EditorWorkspace
          key={versionId}
          workflowId={workflow.id}
          versionId={versionId}
          initialGraph={graph}
          onPersistenceChange={handlePersistenceChange}
          saveRequestRef={saveRequestRef}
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
          <p className="text-sm text-foreground-secondary">
            {workflow ? "Carregando grafo…" : "Carregando workflow…"}
          </p>
        </div>
      )}
    </div>
  );
}
