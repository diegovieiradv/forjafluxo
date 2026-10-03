import type { ReactNode } from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { ShellProvider } from "@/components/app/shell-provider";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";

/**
 * Layout do shell das cinco áreas (/dashboard, /workflows, /executions,
 * /credentials, /settings). Server Component por padrão: só o `RouteGuard`,
 * `MenuToggle`, `Sidebar` e os providers são client components.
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
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8 lg:px-8">
              {/* Conteúdo privado: só renderiza após `authenticated`. */}
              <RouteGuard>{children}</RouteGuard>
            </div>
          </main>
        </div>
      </div>
    </ShellProvider>
  );
}
