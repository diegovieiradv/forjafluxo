import { expect, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { API_URL } from "./env";

/**
 * Utilitários da homologação E2E (Gate 4 — Prompt 15.2).
 *
 * Regras deste pacote:
 *  - dados de teste ISOLADOS e NÃO destrutivos: cada teste registra seu próprio
 *    usuário (sufixo único por execução) e cria os workflows que usa; nada é
 *    excluído e nenhum dado de terceiros é lido ou alterado;
 *  - nenhum segredo aqui: credenciais são geradas por execução e nunca vêm de
 *    `.env`; o token JWT fica só em memória e jamais é logado/impresso;
 *  - interações de UI reais; `page.route` (mock de rede) só em E2E-09/E2E-10.
 */

/* ------------------------------------------------------------------ tipos */

export interface TestUser {
  email: string;
  password: string;
}

/** Nó no formato de troca com o backend (JSONB em `config`). */
export interface GraphNode {
  id: string;
  nodeKey: string;
  nodeType: string;
  positionX: number;
  positionY: number;
  config: Record<string, unknown> | null;
}

/** Conexão no formato de troca com o backend. */
export interface GraphConnection {
  id: string;
  workflowVersionId: string;
  sourceNodeId: string;
  targetNodeId: string;
  sourceHandle: string | null;
  targetHandle: string | null;
  metadata: Record<string, unknown> | null;
}

/** Grafo completo de uma versão (o backend substitui tudo a cada gravação). */
export interface GraphData {
  workflowVersionId: string;
  nodes: GraphNode[];
  connections: GraphConnection[];
}

/** Resultado do setup: usuário + sessão API + workflow/versão criados. */
export interface SeededWorkflow {
  user: TestUser;
  token: string;
  workflowId: string;
  versionId: string;
  workflowName: string;
  graph: GraphData;
}

/* ------------------------------------------------------------- dados únicos */

let sequence = 0;

/**
 * Sufixo único por usuário/execução: timestamp base36 + sequência interna +
 * trecho de UUID. Garante e-mail novo a cada teste e a cada reexecução, sem
 * colidir com dados de outras execuções (nada é apagado depois).
 */
export function uniqueSuffix(): string {
  sequence += 1;
  return `${Date.now().toString(36)}${sequence}${randomUUID().slice(0, 6)}`;
}

/* --------------------------------------------------------------- API (setup) */

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface ApiOptions {
  method?: HttpMethod;
  token?: string;
  data?: unknown;
}

/**
 * Chamada de setup/assert feita FORA do navegador (Playwright request context),
 * contra a API real em `API_URL`. Falha HTTP vira erro legível com o corpo da
 * resposta (o backend devolve envelope de erro, nunca token).
 */
async function apiFetch(
  request: APIRequestContext,
  pathName: string,
  options: ApiOptions = {},
): Promise<APIResponse> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const response = await request.fetch(`${API_URL}${pathName}`, {
    method: options.method ?? "GET",
    headers,
    data: options.data,
  });

  if (!response.ok()) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `${options.method ?? "GET"} ${pathName} falhou com HTTP ${response.status()}: ${body.slice(0, 300)}`,
    );
  }
  return response;
}

async function apiJson<T>(
  request: APIRequestContext,
  pathName: string,
  options: ApiOptions = {},
): Promise<T> {
  const response = await apiFetch(request, pathName, options);
  return (await response.json()) as T;
}

/** POST /api/auth/register — 201. NÃO autentica; o login é feito pela UI. */
export async function registerUser(request: APIRequestContext): Promise<TestUser> {
  const suffix = uniqueSuffix();
  const user: TestUser = {
    email: `e2e-${suffix}@exemplo.test`,
    password: `E2e!${suffix}A1`,
  };
  await apiJson(request, "/api/auth/register", {
    method: "POST",
    data: {
      email: user.email,
      password: user.password,
      displayName: "Usuário E2E",
    },
  });
  return user;
}

/** POST /api/auth/login — devolve o JWT em memória (nunca é logado). */
export async function loginApi(
  request: APIRequestContext,
  user: TestUser,
): Promise<string> {
  const body = await apiJson<{ token: string }>(request, "/api/auth/login", {
    method: "POST",
    data: { email: user.email, password: user.password },
  });
  return body.token;
}

/** POST /api/workflows — 201. */
export async function createWorkflowApi(
  request: APIRequestContext,
  token: string,
  name: string,
): Promise<string> {
  const workflow = await apiJson<{ id: string }>(request, "/api/workflows", {
    method: "POST",
    token,
    data: { name },
  });
  return workflow.id;
}

/** POST /api/workflows/{id}/versions — 201 com a nova versão DRAFT. */
export async function createVersionApi(
  request: APIRequestContext,
  token: string,
  workflowId: string,
): Promise<string> {
  const version = await apiJson<{ id: string }>(
    request,
    `/api/workflows/${workflowId}/versions`,
    { method: "POST", token },
  );
  return version.id;
}

/** POST /api/workflows/{id}/versions/{versionId}/graph — grava o grafo inteiro. */
export async function saveGraphApi(
  request: APIRequestContext,
  token: string,
  workflowId: string,
  versionId: string,
  graph: GraphData,
): Promise<void> {
  await apiFetch(
    request,
    `/api/workflows/${workflowId}/versions/${versionId}/graph`,
    { method: "POST", token, data: graph },
  );
}

/** GET /api/workflows/{id}/versions/{versionId}/graph — grafo atual no servidor. */
export async function getGraphApi(
  request: APIRequestContext,
  token: string,
  workflowId: string,
  versionId: string,
): Promise<GraphData> {
  return apiJson<GraphData>(
    request,
    `/api/workflows/${workflowId}/versions/${versionId}/graph`,
    { token },
  );
}

/* ---------------------------------------------------------- grafo (seeding) */

/**
 * Configs dos nós no formato aceito pelo backend. O campo `type` é obrigatório:
 * sem ele `deserializeGraph` cai nos defaults e o cenário perde o que quis
 * semear. O `url` do httpRequest é sempre http(s) quando o cenário é válido —
 * o backend rejeita string vazia (`INVALID_URL`).
 */
export const nodeConfig = {
  manualTrigger(): Record<string, unknown> {
    return { type: "manualTrigger", label: "Gatilho Manual", description: "" };
  },
  webhookTrigger(): Record<string, unknown> {
    return {
      type: "webhookTrigger",
      label: "Gatilho Webhook",
      description: "",
      httpMethod: "POST",
    };
  },
  httpRequest(url: string): Record<string, unknown> {
    return {
      type: "httpRequest",
      label: "Requisição HTTP",
      url,
      httpMethod: "GET",
      timeoutMs: 30_000,
      headers: [],
    };
  },
  condition(field: string): Record<string, unknown> {
    return {
      type: "condition",
      label: "Condição",
      description: "",
      field,
      operator: "equals",
      value: "",
    };
  },
};

/** Cria um nó com UUID próprio (o backend exige UUID em `id`/`nodeKey`). */
export function graphNode(
  nodeType: string,
  config: Record<string, unknown>,
  positionX: number,
  positionY: number,
): GraphNode {
  const id = randomUUID();
  return { id, nodeKey: id, nodeType, positionX, positionY, config };
}

/**
 * Cria uma conexão `out → in`. O `workflowVersionId` é preenchido por
 * `seedWorkflow` (a versão só existe depois).
 */
export function graphConnection(source: GraphNode, target: GraphNode): GraphConnection {
  return {
    id: randomUUID(),
    workflowVersionId: "",
    sourceNodeId: source.id,
    targetNodeId: target.id,
    sourceHandle: "out",
    targetHandle: "in",
    metadata: null,
  };
}

/**
 * Cria o workflow/versão já com o grafo semeado via API e devolve as credenciais
 * de teste. Nada é excluído ao final: os dados ficam isolados no usuário criado
 * para a execução.
 */
export async function seedWorkflow(
  request: APIRequestContext,
  nodes: GraphNode[] = [],
  connections: GraphConnection[] = [],
  label = "Workflow E2E",
): Promise<SeededWorkflow> {
  const user = await registerUser(request);
  const token = await loginApi(request, user);
  const workflowName = `${label} ${uniqueSuffix()}`;
  const workflowId = await createWorkflowApi(request, token, workflowName);
  const versionId = await createVersionApi(request, token, workflowId);

  const graph: GraphData = {
    workflowVersionId: versionId,
    nodes,
    connections: connections.map((connection) => ({
      ...connection,
      workflowVersionId: versionId,
    })),
  };
  await saveGraphApi(request, token, workflowId, versionId, graph);

  return { user, token, workflowId, versionId, workflowName, graph };
}

/* ----------------------------------------------------------------- UI (navegador) */

/** Fecha a sessão atual e entra pela tela de login (fluxo real do produto). */
export async function loginViaUI(page: Page, user: TestUser): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByLabel("Senha").fill(user.password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL("**/dashboard");
}

/** Abre o editor e espera o canvas + botão de validação estarem prontos. */
export async function openEditor(
  page: Page,
  workflowId: string,
  expectedNodes?: number,
): Promise<void> {
  await page.goto(`/workflows/${workflowId}/editor`);
  await expect(page.locator(".react-flow")).toBeVisible();
  await expect(page.getByRole("button", { name: "Validar" })).toBeVisible();
  if (expectedNodes !== undefined) {
    await expect(page.locator(".react-flow__node")).toHaveCount(expectedNodes);
  }
}

/** Login pela UI + abertura do editor no mesmo passo. */
export async function loginAndOpenEditor(
  page: Page,
  user: TestUser,
  workflowId: string,
  expectedNodes?: number,
): Promise<void> {
  await loginViaUI(page, user);
  await openEditor(page, workflowId, expectedNodes);
}

/* --------------------------------------------------------------- localizadores */

/** Raiz do React Flow (canvas). */
export const canvas = (page: Page) => page.locator(".react-flow");

/** Nó do canvas identificado pelo rótulo visível do card. */
export const nodeByLabel = (page: Page, label: string) =>
  page.locator(".react-flow__node").filter({ hasText: label });

/** Seção "Validação do Workflow" (filha da coluna do canvas, abaixo dele). */
export const validationSection = (page: Page) =>
  page.locator("section").filter({ hasText: "Validação do Workflow" });

/** Botão "Validar" da seção de validação. */
export const validateButton = (page: Page) =>
  page.getByRole("button", { name: "Validar" });

/** Banner "Validação concluída sem erros." */
export const successBanner = (page: Page) =>
  page.getByText("Validação concluída sem erros.");

/**
 * Espera a validação TERMINAR e exibir um resultado (sucesso OU lista de
 * erros/avisos). O conteúdo depende do grafo: um nó adicionado pela biblioteca
 * nasce órfão e sem config, então o backend responde com erros — o que a UI
 * exige é apenas que o resultado tenha chegado.
 */
export async function expectValidationFinished(page: Page): Promise<void> {
  await expect
    .poll(
      async () =>
        (await successBanner(page).count()) +
        (await page.getByText("Erro (").count()) +
        (await page.getByText("Aviso (").count()),
      { timeout: 15_000 },
    )
    .toBeGreaterThan(0);
}

/* ------------------------------------------------------------- artefatos */

/** Diretório NÃO versionado dos screenshots de cenário. */
export const ARTIFACTS_DIR = path.join(__dirname, "artifacts");

/**
 * Screenshot do cenário em `e2e/artifacts/` (ignorado pelo Git). Devolve o
 * caminho do arquivo para o relatório final.
 */
export async function screenshotScenario(page: Page, name: string): Promise<string> {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
  const file = path.join(ARTIFACTS_DIR, `${name}.png`);
  await page.screenshot({ path: file });
  return file;
}

/* --------------------------------------------------------------- geometria */

/** Caixa (viewport) de um elemento, com mensagem clara se estiver ausente. */
export async function boxOf(
  page: Page,
  locator: ReturnType<Page["locator"]>,
  what: string,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await locator.boundingBox();
  expect(box, `${what} deveria ter caixa visível no viewport`).not.toBeNull();
  return box!;
}

/** Verifica o requisito B-1: canvas com dimensões > 0 e validação ABAIXO dele. */
export async function expectCanvasAndValidationLayout(page: Page): Promise<void> {
  const canvasBox = await boxOf(page, canvas(page), "canvas");
  expect(canvasBox.width, "canvas deve ter largura > 0").toBeGreaterThan(0);
  expect(canvasBox.height, "canvas deve ter altura > 0").toBeGreaterThan(0);

  const sectionBox = await boxOf(page, validationSection(page), "seção de validação");
  expect(
    sectionBox.y,
    "a seção de validação deve ficar abaixo do canvas",
  ).toBeGreaterThanOrEqual(canvasBox.y + canvasBox.height - 2);
}
