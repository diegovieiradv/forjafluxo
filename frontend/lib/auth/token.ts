/**
 * Armazenamento do JWT da sessão.
 *
 * Trade-off documentado (MVP):
 *  - `sessionStorage` tem escopo POR ABA e expira ao fechar o navegador: evita
 *    persistir credencial em máquina compartilhada e não é enviado automaticamente
 *    em requisições cross-site (imune a CSRF por natureza do armazenamento);
 *  - NÃO protege contra XSS: um script injetado consegue ler o valor. A mitigação
 *    nesta fase é nunca expor o token (contexto, DOM, logs, URLs);
 *  - não há refresh token: o backend emite JWT HS256 válido por 24h e o logout é
 *    puramente client-side (o backend é stateless);
 *  - alternativas REJEITADAS para o MVP: `localStorage` (persistência ampliada,
 *    mesmo risco de XSS) e cookie httpOnly via BFF (exigiria um proxy/rotas
 *    próprias no front, fora do escopo da fundação).
 *
 * Acessos de `sessionStorage` são protegidos por `typeof window` para que nenhum
 * módulo que importe este arquivo quebre em SSR (Node não tem `window`).
 */

/** Chave única do token no `sessionStorage`. */
const TOKEN_KEY = "flowforge.token";

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    // Storage pode lançar (ex.: navegador com dados do site bloqueados).
    return null;
  }
}

/** Lê o token atual. `null` quando não há sessão ou o storage está indisponível. */
export function getToken(): string | null {
  const store = storage();
  if (store === null) return null;
  try {
    return store.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Persiste o token recém-recebido do login. Silencioso: storage indisponível não derruba o fluxo. */
export function setToken(token: string): void {
  const store = storage();
  if (store === null) return;
  try {
    store.setItem(TOKEN_KEY, token);
  } catch {
    // Ignorado de propósito: sem storage o login degrada para "não autenticado".
  }
}

/** Remove o token (logout e sessão inválida). Idempotente. */
export function clearToken(): void {
  const store = storage();
  if (store === null) return;
  try {
    store.removeItem(TOKEN_KEY);
  } catch {
    // Ignorado de propósito — limpar uma sessão já inexistente não é erro.
  }
}
