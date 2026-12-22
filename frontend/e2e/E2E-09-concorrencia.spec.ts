import { expect, test } from "@playwright/test";
import {
  graphConnection,
  graphNode,
  loginAndOpenEditor,
  nodeConfig,
  screenshotScenario,
  seedWorkflow,
  successBanner,
} from "./helpers";

/**
 * E2E-09 — Concorrência de validação (USO DE `page.route` — MOCK DE REDE).
 *
 * Este é um dos DOIS cenários autorizados a interceptar rede: a primeira
 * validação é adiada 2,5s pelo mock e devolve um resultado obsoleto
 * (`STALE_RESULT`); enquanto ela está em voo o grafo muda (invalidação) e uma
 * segunda validação responde na hora. O estado final deve ser o da SEGUNDA
 * resposta — a primeira é descartada por `requestId`/snapshot.
 */
test("E2E-09 — concorrência: resposta obsoleta de validação é descartada", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("https://exemplo.test/api"), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, http],
    [graphConnection(trigger, http)],
    "E2E-09 concorrência",
  );

  // MOCK DE REDE (somente E2E-09): /validate respondido pelo interceptador.
  let validateCalls = 0;
  const stalePayload = {
    valid: false,
    errors: [
      {
        code: "STALE_RESULT",
        message: "Resposta obsoleta da primeira validação",
        nodeId: null,
        edgeId: null,
        severity: "ERROR",
      },
    ],
    warnings: [],
    versionId: seeded.versionId,
    validatedAt: new Date().toISOString(),
  };
  const freshPayload = {
    valid: true,
    errors: [],
    warnings: [],
    versionId: seeded.versionId,
    validatedAt: new Date().toISOString(),
  };

  await page.route("**/validate", async (route) => {
    validateCalls += 1;
    if (validateCalls === 1) {
      // Resposta LENTA: chega depois da segunda validação já ter respondido.
      await new Promise((resolve) => setTimeout(resolve, 2_500));
      await route.fulfill({ json: stalePayload });
      return;
    }
    await route.fulfill({ json: freshPayload });
  });

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);

  // 1ª validação: dispara e fica pendente no mock.
  await page.getByRole("button", { name: "Validar" }).click();
  await expect.poll(() => validateCalls).toBe(1);

  // Mudança REAL de grafo enquanto a resposta está em voo: invalida o estado.
  await page.getByRole("button", { name: "Adicionar Condição" }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Validar" })).toBeEnabled();

  // 2ª validação: resposta imediata do mock.
  await page.getByRole("button", { name: "Validar" }).click();
  await expect(successBanner(page)).toBeVisible();
  await expect.poll(() => validateCalls).toBe(2);

  // Passa do instante em que a resposta obsoleta (2,5s) seria aplicada.
  await page.waitForTimeout(3_000);

  // A UI continua mostrando a resposta MAIS RECENTE, nunca a obsoleta.
  await expect(successBanner(page)).toBeVisible();
  await expect(page.getByText("STALE_RESULT")).toHaveCount(0);
  await expect(page.getByText("Resposta obsoleta")).toHaveCount(0);
  await expect(page.getByText("Erro (")).toHaveCount(0);

  const file = await screenshotScenario(page, "E2E-09-concorrencia");
  console.log(`[screenshot] ${file}`);
});
