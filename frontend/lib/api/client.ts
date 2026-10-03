import { getToken } from "@/lib/auth/token";
import { parseApiError } from "./errors";

/**
 * Cliente HTTP centralizado do frontend.
 *
 * TODA chamada à API passa por aqui: nada de `fetch` espalhado pelas telas.
 * O token JWT nunca aparece em URL, log ou mensagem de erro — só no header
 * `Authorization`, montado aqui e nunca inspecionado por quem consome.
 */

type UnauthorizedHandler = () => void;

/**
 * Único handler global de 401. Registrado uma única vez pelo `AuthProvider`
 * (que faz o logout lógico) e anulado no unmount dele.
 */
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Body serializado como JSON. `undefined` não envia corpo. */
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Base URL da API a partir de `NEXT_PUBLIC_API_URL`.
 * Sem fallback hardcoded: URL errada é bug de configuração e precisa ser óbvio.
 * (No bundle do browser a variável é embutida pelo Next no build.)
 */
export function resolveApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) {
    throw new Error(
      "NEXT_PUBLIC_API_URL não definida. Copie .env.example para .env.local e informe a URL da API.",
    );
  }
  return raw.replace(/\/+$/, "");
}

function isAbortError(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    (cause as { name?: unknown }).name === "AbortError"
  );
}

function joinUrl(base: string, path: string): string {
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
}

/**
 * Executa uma requisição e devolve o body já tipado.
 *
 * Regras de parsing:
 *  - 204 / body vazio  -> `undefined as T`
 *  - JSON válido e 2xx  -> o objeto parseado
 *  - qualquer status !ok -> lança `ApiError`
 *  - falha de rede       -> `ApiError` com `status === 0`
 *  - 401                -> dispara o handler global (logout lógico) e lança
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = "GET", body, signal } = options;
  const url = joinUrl(resolveApiBaseUrl(), path);

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (cause) {
    // Cancelamento não é erro de API: repassa para quem abortou.
    if (isAbortError(cause)) throw cause;
    // Falha de rede: status 0 com mensagem amigável (o detalhe técnico fica de fora).
    throw parseApiError(0, undefined);
  }

  const text = await response.text().catch(() => "");
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = undefined;
    }
  }

  if (!response.ok) {
    const apiError = parseApiError(response.status, payload);
    if (response.status === 401) unauthorizedHandler?.();
    throw apiError;
  }

  if (response.status === 204 || payload === undefined) {
    return undefined as T;
  }
  return payload as T;
}
