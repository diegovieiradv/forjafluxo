import { apiRequest } from "./client";

/**
 * Funções tipadas dos contratos reais do backend (auditados no código Java).
 * As telas nunca montam URLs nem bodies: só chamam estas funções.
 */

/* ------------------------------------------------------------------ auth */

export interface UserResponse {
  id: string;
  email: string;
  displayName: string | null;
  /** ISO 8601. */
  createdAt: string;
}

export interface LoginResponse {
  token: string;
  tokenType: "Bearer";
  /** Segundos até expirar (86400 = 24h). */
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  /** Opcional no backend (max 100). */
  displayName?: string;
}

/**
 * POST /api/auth/register — 201. NÃO autentica: o backend não devolve token.
 * Quem registra precisa entrar em seguida pela tela de login.
 */
export function register(body: RegisterRequest): Promise<UserResponse> {
  return apiRequest<UserResponse>("/api/auth/register", { method: "POST", body });
}

/** POST /api/auth/login — 200 com `{ token, tokenType, expiresIn }`. 401 = credenciais inválidas. */
export function login(body: LoginRequest): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/api/auth/login", { method: "POST", body });
}

/** GET /api/auth/me — 200 com o usuário do token; 401 sem token/inválido/expirado. */
export function fetchMe(signal?: AbortSignal): Promise<UserResponse> {
  return apiRequest<UserResponse>("/api/auth/me", { signal });
}

/* ------------------------------------------------------------- workflows */

export type WorkflowStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export interface WorkflowResponse {
  id: string;
  name: string;
  description: string | null;
  status: WorkflowStatus;
  /** ISO 8601. */
  createdAt: string;
  /** ISO 8601. */
  updatedAt: string;
}

/**
 * Body aceito pelo backend para criar/editar.
 * `status` e `userId` são derivados do servidor e NUNCA podem ser enviados.
 */
export interface WorkflowRequest {
  name: string;
  description?: string;
}

/** Página do backend: `{ content, totalElements, totalPages, number, size }`. */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

/** Só os campos que o backend aceita — garante que status/userId jamais saiam daqui. */
function toWorkflowPayload(body: WorkflowRequest): WorkflowRequest {
  return body.description === undefined
    ? { name: body.name }
    : { name: body.name, description: body.description };
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

/** GET /api/workflows?page=&size= — 200. page default 0, size default 20, size máx 100. */
export function listWorkflows(
  page = 0,
  size = 20,
  signal?: AbortSignal,
): Promise<Page<WorkflowResponse>> {
  const query = new URLSearchParams({
    page: String(clamp(page, 0, Number.MAX_SAFE_INTEGER, 0)),
    size: String(clamp(size, 1, 100, 20)),
  });
  return apiRequest<Page<WorkflowResponse>>(`/api/workflows?${query.toString()}`, {
    signal,
  });
}

/** GET /api/workflows/{id} — 200 ou 404 (inclusive para recurso de outro usuário). */
export function getWorkflow(id: string, signal?: AbortSignal): Promise<WorkflowResponse> {
  return apiRequest<WorkflowResponse>(`/api/workflows/${encodeURIComponent(id)}`, { signal });
}

/** POST /api/workflows — 201 com o workflow criado (status inicial DRAFT). */
export function createWorkflow(body: WorkflowRequest): Promise<WorkflowResponse> {
  return apiRequest<WorkflowResponse>("/api/workflows", {
    method: "POST",
    body: toWorkflowPayload(body),
  });
}

/** PUT /api/workflows/{id} — 200 | 400 | 404. */
export function updateWorkflow(
  id: string,
  body: WorkflowRequest,
): Promise<WorkflowResponse> {
  return apiRequest<WorkflowResponse>(`/api/workflows/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: toWorkflowPayload(body),
  });
}

/** DELETE /api/workflows/{id} — 204 | 404 | 409 (409 = workflow com execuções). */
export async function deleteWorkflow(id: string): Promise<void> {
  await apiRequest<void>(`/api/workflows/${encodeURIComponent(id)}`, { method: "DELETE" });
}
