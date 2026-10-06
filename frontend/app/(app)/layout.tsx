import type { ReactNode } from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { ShellProvider } from "@/components/app/shell-provider";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";

/**
 * Layout do shell das áreas privadas (/dashboard, /workflows, /executions,
 * /credentials, /settings e /workflows/{id}/editor). Server Component por
 * padrão: só o `RouteGuard`, `MenuToggle`, `Sidebar` e os providers são client
 * components.
 *
 * O container de largura (`max-w-6xl`) não mora aqui: ele fica no layout do
 * route group `(pages)`, para que o editor — que ocupa a largura total — possa
 * existir como irmão desse grupo sem herdar o container.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ShellProvider>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-accent focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground"
      >
        Pular para o conteúdo
      </a>

      <div className="flex min-h-screen">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main id="conteudo" className="flex-1">
            {/* Conteúdo privado: só renderiza após `authenticated`. */}
            <RouteGuard>{children}</RouteGuard>
          </main>
        </div>
      </div>
    </ShellProvider>
  );
}
