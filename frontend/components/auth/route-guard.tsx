"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { SessionLoading } from "./session-loading";

/**
 * Protege todas as rotas privadas do grupo `(app)`.
 *
 * Regras:
 *  - `initializing`    -> loader (nada privado é renderizado);
 *  - `unauthenticated` -> mantém o loader e dispara UM `router.replace("/login")`
 *    (o efeito só depende de `status`, então não há loop nem spam de navegação);
 *  - `authenticated`   -> renderiza `children`.
 *
 * Anti-flash: `children` só existe depois do `authenticated`, nunca antes.
 */
export function RouteGuard({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status !== "unauthenticated") return;
    router.replace("/login");
  }, [status, router]);

  if (status !== "authenticated") return <SessionLoading />;

  return <>{children}</>;
}
