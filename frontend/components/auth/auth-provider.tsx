"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { setUnauthorizedHandler } from "@/lib/api/client";
import {
  fetchMe,
  login as loginRequest,
  register as registerRequest,
  type RegisterRequest,
  type UserResponse,
} from "@/lib/api/endpoints";
import { isApiError } from "@/lib/api/errors";
import { clearToken, getToken, setToken } from "@/lib/auth/token";

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated";

export interface AuthContextValue {
  /** `initializing` = verificando a sessão existente no bootstrap. */
  status: AuthStatus;
  /** Usuário autenticado; `null` fora de `authenticated`. O token NUNCA fica aqui. */
  user: UserResponse | null;
  login: (email: string, password: string) => Promise<void>;
  /** Registra e devolve o usuário. NÃO autentica (o backend não emite token). */
  register: (payload: RegisterRequest) => Promise<UserResponse>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Falha de rede (status 0) não deve destruir uma sessão potencialmente válida. */
function isNetworkError(error: unknown): boolean {
  return isApiError(error) && error.status === 0;
}

/**
 * Estado de autenticação da aplicação.
 *
 * Contexto SEPARADO do `ShellProvider`: shell é layout, auth é sessão.
 * O token vive apenas no `sessionStorage` (ver `lib/auth/token.ts`) e nunca
 * é exposto neste contexto, no DOM ou em logs.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("initializing");
  const [user, setUser] = useState<UserResponse | null>(null);

  // Espelho síncrono do status para o handler de 401 ser idempotente sem
  // depender de re-render (o handler precisa de uma referência estável).
  const statusRef = useRef<AuthStatus>("initializing");

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  /** Transição única para "sem sessão". Idempotente: no-op se já desautenticado. */
  const markUnauthenticated = useCallback(() => {
    if (statusRef.current === "unauthenticated") return;
    statusRef.current = "unauthenticated";
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const markAuthenticated = useCallback((me: UserResponse) => {
    statusRef.current = "authenticated";
    setUser(me);
    setStatus("authenticated");
  }, []);

  // Handler global de 401 ( registrado uma única vez; anulado no unmount ).
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken();
      markUnauthenticated();
    });
    return () => setUnauthorizedHandler(null);
  }, [markUnauthenticated]);

  // Bootstrap da sessão — roda uma única vez.
  useEffect(() => {
    if (!getToken()) {
      markUnauthenticated();
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const me = await fetchMe();
        if (!cancelled) markAuthenticated(me);
      } catch (error) {
        if (cancelled) return;
        // 401/4xx = sessão realmente inválida -> apaga o token.
        // Rede (status 0) = mantém o token para não matar sessão boa por queda.
        if (!isNetworkError(error)) clearToken();
        markUnauthenticated();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [markAuthenticated, markUnauthenticated]);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await loginRequest({ email, password });
      setToken(session.token);
      try {
        markAuthenticated(await fetchMe());
      } catch (error) {
        // Token recém-emissão: só descarta se não for falha de rede.
        if (!isNetworkError(error)) clearToken();
        markUnauthenticated();
        throw error;
      }
    },
    [markAuthenticated, markUnauthenticated],
  );

  const register = useCallback(
    async (payload: RegisterRequest) => registerRequest(payload),
    [],
  );

  const logout = useCallback(() => {
    clearToken();
    markUnauthenticated();
  }, [markUnauthenticated]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, logout }),
    [status, user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth precisa ser usado dentro de <AuthProvider>.");
  }
  return context;
}
