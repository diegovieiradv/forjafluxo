"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";

/**
 * Identificador da sessão + sair, exibido na topbar.
 * Mostra apenas `displayName` (ou o e-mail como fallback) — nunca o token.
 */
export function UserMenu() {
  const { user, logout } = useAuth();

  // Ainda verificando a sessão (ou sessão inválida): topbar fica limpa.
  if (!user) return null;

  const identifier = user.displayName?.trim() || user.email;

  return (
    <div className="ml-auto flex min-w-0 items-center gap-3">
      <span
        className="hidden max-w-40 truncate text-sm text-foreground-secondary sm:inline md:max-w-56"
        title={identifier}
      >
        {identifier}
      </span>
      <Button
        variant="secondary"
        size="sm"
        onClick={logout}
        aria-label={`Sair da conta de ${identifier}`}
      >
        Sair
      </Button>
    </div>
  );
}
