import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest, resolveApiBaseUrl, setUnauthorizedHandler } from "./client";
import { ApiError } from "./errors";
import { clearToken, setToken } from "@/lib/auth/token";

const BASE = "http://api.test";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function noContent(): Response {
  return new Response(null, { status: 204 });
}

const fetchMock = vi.fn<typeof fetch>();

/** `sessionStorage` em memória: o token só existe se houver `window`. */
function stubSessionWindow(): void {
  const map = new Map<string, string>();
  vi.stubGlobal("window", {
    sessionStorage: {
      get length() {
        return map.size;
      },
      clear: () => map.clear(),
      getItem: (key: string) => (map.has(key) ? (map.get(key) as string) : null),
      key: (index: number) => Array.from(map.keys())[index] ?? null,
      removeItem: (key: string) => {
        map.delete(key);
      },
      setItem: (key: string, value: string) => {
        map.set(key, String(value));
      },
    } satisfies Storage,
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  stubSessionWindow();
  clearToken();
  setUnauthorizedHandler(null);
  vi.stubEnv("NEXT_PUBLIC_API_URL", BASE);
});

afterEach(() => {
  setUnauthorizedHandler(null);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("resolveApiBaseUrl", () => {
  it("lê a URL de NEXT_PUBLIC_API_URL sem fallback hardcoded", () => {
    expect(resolveApiBaseUrl()).toBe(BASE);
  });

  it("remove barras finais para evitar URLs duplicadas", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test:8080///");

    expect(resolveApiBaseUrl()).toBe("http://api.test:8080");
  });

  it("falha de propósito quando a variável não está definida", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");

    expect(() => resolveApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_URL/);
  });
});

describe("apiRequest", () => {
  it("monta a URL a partir da base configurada", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { ok: true }));

    await apiRequest("/api/auth/me");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${BASE}/api/auth/me`);
  });

  it("não envia Authorization quando não há token", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, {}));

    await apiRequest("/api/workflows");

    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.headers).toEqual({ Accept: "application/json" });
    expect(init?.headers).not.toHaveProperty("Authorization");
  });

  it("envia o token como Bearer quando existe", async () => {
    setToken("jwt-teste");
    fetchMock.mockResolvedValueOnce(jsonResponse(200, {}));

    await apiRequest("/api/auth/me");

    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.headers).toMatchObject({
      Accept: "application/json",
      Authorization: "Bearer jwt-teste",
    });
  });

  it("envia body JSON com Content-Type no POST", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(201, { id: "1" }));

    await apiRequest("/api/workflows", {
      method: "POST",
      body: { name: "Meu fluxo" },
    });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${BASE}/api/workflows`);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(init?.body).toBe(JSON.stringify({ name: "Meu fluxo" }));
  });

  it("não envia corpo em GET", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { content: [] }));

    await apiRequest("/api/workflows?page=0&size=20");

    expect(fetchMock.mock.calls[0]?.[1]?.body).toBeUndefined();
  });

  it("devolve undefined em 204 (DELETE)", async () => {
    fetchMock.mockResolvedValueOnce(noContent());

    const result = await apiRequest<void>("/api/workflows/abc", { method: "DELETE" });

    expect(result).toBeUndefined();
  });

  it("devolve o JSON parseado em 2xx", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { content: [], totalElements: 0 }));

    const result = await apiRequest<{ totalElements: number }>("/api/workflows");

    expect(result).toEqual({ content: [], totalElements: 0 });
  });

  it("lança ApiError com a mensagem do envelope em !ok", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(409, {
        status: 409,
        error: "Conflict",
        message: "workflow possui execuções",
      }),
    );

    const failure = apiRequest("/api/workflows/abc", { method: "DELETE" });

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({
      status: 409,
      error: "Conflict",
      message: "workflow possui execuções",
    });
  });

  it("lança ApiError com fallback PT-BR quando o corpo não é JSON", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("<html>502</html>", {
        status: 502,
        headers: { "Content-Type": "text/html" },
      }),
    );

    const failure = apiRequest("/api/workflows");

    await expect(failure).rejects.toMatchObject({
      status: 502,
      message: "O servidor encontrou um erro inesperado. Tente novamente em instantes.",
    });
  });

  it("dispara o handler global uma única vez em 401", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(
      jsonResponse(401, {
        status: 401,
        error: "Unauthorized",
        message: "Invalid token",
      }),
    );

    await expect(apiRequest("/api/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("NÃO dispara o handler global em outros status", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValueOnce(jsonResponse(403, { status: 403, error: "Forbidden", message: "x" }));

    await expect(apiRequest("/api/workflows")).rejects.toMatchObject({ status: 403 });
    expect(handler).not.toHaveBeenCalled();
  });

  it("converte falha de rede em ApiError de status 0", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const failure = apiRequest("/api/workflows");

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({
      status: 0,
      error: "Network Error",
    });
  });

  it("propaga AbortError sem converter em ApiError", async () => {
    const abort = new DOMException("aborted", "AbortError");
    fetchMock.mockRejectedValueOnce(abort);

    const failure = apiRequest("/api/workflows", { signal: new AbortController().signal });

    await expect(failure).rejects.toBe(abort);
  });
});
