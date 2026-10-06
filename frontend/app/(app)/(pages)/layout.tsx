import type { ReactNode } from "react";

/**
 * Container padrão das páginas do shell (largura máxima + respiro).
 *
 * Vive em um route group `(pages)` de propósito: o editor de workflow precisa
 * da largura total da área de conteúdo e fica como irmão deste grupo dentro de
 * `(app)`, herdando o shell (sidebar/topbar/RouteGuard) mas não o container.
 *
 * Route groups não aparecem na URL — `/dashboard`, `/workflows` e os demais
 * endereços continuam exatamente os mesmos de antes.
 */
export default function PagesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8 lg:px-8">
      {children}
    </div>
  );
}
