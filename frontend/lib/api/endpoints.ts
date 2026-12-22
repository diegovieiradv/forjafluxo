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

/* ------------------------------------------------------------- versions */

export type WorkflowVersionStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export interface WorkflowVersionResponse {
  id: string;
  versionNumber: number;
  status: WorkflowVersionStatus;
  /** ISO 8601. */
  createdAt: string;
  /** ISO 8601. */
  updatedAt: string;
}

/**
 * GET /api/workflows/{id}/versions?page=&size= — 200 paginado.
 * A ordenação é fixa no backend (`versionNumber DESC`), então a primeira
 * página traz sempre a versão mais recente.
 */
export function listVersions(
  workflowId: string,
  page = 0,
  size = 20,
  signal?: AbortSignal,
): Promise<Page<WorkflowVersionResponse>> {
  const query = new URLSearchParams({
    page: String(clamp(page, 0, Number.MAX_SAFE_INTEGER, 0)),
    size: String(clamp(size, 1, 100, 20)),
  });
  return apiRequest<Page<WorkflowVersionResponse>>(
    `/api/workflows/${encodeURIComponent(workflowId)}/versions?${query.toString()}`,
    { signal },
  );
}

/** POST /api/workflows/{id}/versions — 201 com a nova versão DRAFT. Body ignorado. */
export function createVersion(
  workflowId: string,
  signal?: AbortSignal,
): Promise<WorkflowVersionResponse> {
  return apiRequest<WorkflowVersionResponse>(
    `/api/workflows/${encodeURIComponent(workflowId)}/versions`,
    { method: "POST", signal },
  );
}

/* --------------------------------------------------------------- graph */

/** Nó no formato de troca com o backend (JSONB em `config`). */
export interface NodeDTO {
  id: string;
  /** Chave estável do nó dentro da versão — o editor envia o próprio id. */
  nodeKey: string;
  /** Tipo do catálogo (ex.: `"httpRequest"`); fora do catálogo é descartado. */
  nodeType: string;
  positionX: number;
  positionY: number;
  config: Record<string, unknown> | null;
}

/** Conexão no formato de troca com o backend (JSONB em `metadata`). */
export interface ConnectionDTO {
  id: string;
  workflowVersionId: string;
  sourceNodeId: string;
  targetNodeId: string;
  sourceHandle: string | null;
  targetHandle: string | null;
  metadata: Record<string, unknown> | null;
}

/** Grafo COMPLETO de uma versão: o backend substitui tudo a cada gravação. */
export interface WorkflowVersionGraphDataDTO {
  workflowVersionId: string;
  nodes: NodeDTO[];
  connections: ConnectionDTO[];
}

/** GET /api/workflows/{id}/versions/{versionId}/graph — 200 com o grafo (vazio numa versão nova). */
export function getGraph(
  workflowId: string,
  versionId: string,
  signal?: AbortSignal,
): Promise<WorkflowVersionGraphDataDTO> {
  return apiRequest<WorkflowVersionGraphDataDTO>(
    `/api/workflows/${encodeURIComponent(workflowId)}/versions/${encodeURIComponent(versionId)}/graph`,
    { signal },
  );
}

/**
 * POST /api/workflows/{id}/versions/{versionId}/graph — 200 com o grafo salvo.
 * Substitui TODOS os nós e conexões da versão; 400 se o payload for inválido
 * (nulos, ids duplicados/órfãos, self-loop, versionId divergente); 409 se a
 * versão não for mais DRAFT.
 */
export function saveGraph(
  workflowId: string,
  versionId: string,
  graphData: WorkflowVersionGraphDataDTO,
): Promise<WorkflowVersionGraphDataDTO> {
  return apiRequest<WorkflowVersionGraphDataDTO>(
    `/api/workflows/${encodeURIComponent(workflowId)}/versions/${encodeURIComponent(versionId)}/graph`,
    { method: "POST", body: graphData },
  );
}

/* ------------------------------------------------------------- validation */

export interface ValidationIssue {
  code: string;
  message: string;
  nodeId: string | null;
  edgeId: string | null;
  severity: "ERROR" | "WARNING";
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  versionId: string;
  validatedAt: string;
}

export function validateWorkflow(
  workflowId: string,
  versionId: string,
  graphData: WorkflowVersionGraphDataDTO,
  signal?: AbortSignal,
): Promise<ValidationResult> {
  return apiRequest<ValidationResult>(
    `/api/workflows/${encodeURIComponent(workflowId)}/versions/${encodeURIComponent(versionId)}/validate`,
    { method: "POST", body: graphData, signal },
  );
}

