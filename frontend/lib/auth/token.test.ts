import { afterEach, describe, expect, it, vi } from "vitest";
import { clearToken, getToken, setToken } from "./token";

/** Storage em memória com a mesma assinatura do `Storage` do browser. */
function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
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
  };
}

/** Janela falsa apontando para um `sessionStorage` em memória. */
function stubWindow(storage: Storage = createMemoryStorage()): Storage {
  vi.stubGlobal("window", { sessionStorage: storage });
  return storage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("token", () => {
  it("retorna null quando não há window (SSR)", () => {
    expect(getToken()).toBeNull();
    // Operações são no-ops — não podem explodir em servidor.
    expect(() => setToken("abc")).not.toThrow();
    expect(() => clearToken()).not.toThrow();
  });

  it("persiste e lê o token na chave única flowforge.token", () => {
    const store = stubWindow();

    setToken("jwt-de-exemplo");

    expect(store.getItem("flowforge.token")).toBe("jwt-de-exemplo");
    expect(getToken()).toBe("jwt-de-exemplo");
  });

  it("clearToken remove o valor e é idempotente", () => {
    stubWindow();
    setToken("jwt-de-exemplo");

    clearToken();
    expect(getToken()).toBeNull();

    expect(() => clearToken()).not.toThrow();
    expect(getToken()).toBeNull();
  });

  it("degrada para null quando o storage lança", () => {
    vi.stubGlobal("window", {
      get sessionStorage(): Storage {
        throw new Error("storage bloqueado");
      },
    });

    expect(getToken()).toBeNull();
    expect(() => setToken("abc")).not.toThrow();
    expect(() => clearToken()).not.toThrow();
  });

  it("retorna null quando getItem lança", () => {
    stubWindow({
      get length() {
        return 0;
      },
      clear: () => {},
      getItem: () => {
        throw new Error("leitura negada");
      },
      key: () => null,
      removeItem: () => {},
      setItem: () => {},
    });

    expect(getToken()).toBeNull();
  });
});
