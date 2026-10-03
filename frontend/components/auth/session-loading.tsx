/**
 * Bloco de carregamento da sessão, compartilhado pelo `RouteGuard` (rotas
 * privadas) e pelas telas públicas `/login` e `/register` enquanto o bootstrap
 * verifica o token.
 *
 * Sem conteúdo privado e sem spinner chamativo: um bloco centralizado com
 * `role="status"` basta e não inventa animação nova na identidade visual.
 */
export function SessionLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3"
    >
      <span
        aria-hidden="true"
        className="h-6 w-6 rounded-full border-2 border-border border-t-accent"
      />
      <p className="text-sm text-foreground-secondary">Carregando sessão…</p>
    </div>
  );
}
