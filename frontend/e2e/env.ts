/**
 * Variáveis de ambiente da homologação E2E (Gate 4 — Prompt 15.2).
 *
 * Defaults locais seguros; nada de credenciais aqui — os dados do usuário de
 * teste são gerados por execução em `helpers.ts` e nunca vêm de `.env`.
 */

/** Remove barra final para montagem de URLs. */
function trimSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

/** Porta do frontend (`next start`). */
export const FRONTEND_PORT = Number(process.env.E2E_FRONTEND_PORT ?? 3000);

/** Base URL do navegador — origem do app (CORS do backend aceita localhost:3000). */
export const BASE_URL = trimSlash(
  process.env.E2E_BASE_URL ?? `http://localhost:${FRONTEND_PORT}`,
);

/** Base URL da API Spring Boot (setup/assert via API apenas). */
export const API_URL = trimSlash(process.env.E2E_API_URL ?? "http://localhost:8080");
