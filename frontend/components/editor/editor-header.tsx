import Link from "next/link";
import { ArrowLeft, Blocks } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

interface EditorHeaderProps {
  /** Nome do workflow quando carregado; "Editor" enquanto não há dado. */
  title: string;
  description: string;
  /** Detalhe do workflow carregado; lista ainda não há workflow. */
  backHref: string;
  /** O toggle só existe quando há editor aberto (a biblioteca é o drawer < lg). */
  showLibraryToggle: boolean;
  libraryOpen: boolean;
  onToggleLibrary: () => void;
}

/**
 * Cabeçalho do editor.
 *
 * Próprio do editor (e não o `PageHeader`) porque precisa do eyebrow "Editor"
 * acima do H1 — sem alterar o componente compartilhado das demais páginas.
 */
export function EditorHeader({
  title,
  description,
  backHref,
  showLibraryToggle,
  libraryOpen,
  onToggleLibrary,
}: EditorHeaderProps) {
  return (
    <header className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Editor</p>
        <h1 className="truncate text-xl font-semibold text-foreground">{title}</h1>
        <p title={description} className="truncate text-sm text-foreground-secondary">
          {description}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link href={backHref} className={buttonVariants("secondary", "sm")}>
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Voltar
        </Link>
        {showLibraryToggle ? (
          <Button
            variant="ghost"
            size="sm"
            id="node-library-toggle"
            aria-expanded={libraryOpen}
            aria-controls="node-library"
            onClick={onToggleLibrary}
            className="lg:hidden"
          >
            <Blocks aria-hidden="true" className="h-4 w-4" />
            Biblioteca
          </Button>
        ) : null}
      </div>
    </header>
  );
}
