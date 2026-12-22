import { expect, test } from "@playwright/test";
import {
  expectValidationFinished,
  graphConnection,
  graphNode,
  loginAndOpenEditor,
  nodeConfig,
  screenshotScenario,
  seedWorkflow,
  successBanner,
} from "./helpers";

/**
 * E2E-08 — Semântica de invalidação.
 *
 * Mudança REAL no grafo (adicionar nó) limpa o resultado da validação (volta a
 * idle). Uma nova validação reflete o estado atual do grafo (agora inválido →
 * `Erro (`). Interação que NÃO é mudança de conteúdo (selecionar um nó)
 * mantém o resultado visível — seleção/zoom ficam fora do `graphSnapshot`.
 */
test("E2E-08 — mudança de grafo invalida a validação; seleção não invalida", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("https://exemplo.test/api"), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, http],
    [graphConnection(trigger, http)],
    "E2E-08 invalidação",
  );

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);

  // 1) Grafo semeado é válido → valida e chega ao estado de sucesso.
  await page.getByRole("button", { name: "Validar" }).click();
  await expect(successBanner(page)).toBeVisible();

  // 2) Mudança real de conteúdo → resultado é invalidado (volta a idle).
  await page.getByRole("button", { name: "Adicionar Condição" }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(3);
  await expect(successBanner(page)).toHaveCount(0);
  await expect(page.getByText("Erro (")).toHaveCount(0);
  await expect(page.getByText("Aviso (")).toHaveCount(0);

  // 3) Valida de novo: o resultado agora reflete o grafo ATUAL (nó órfão e
  //    sem config → erro), não o antigo estado de sucesso.
  await page.getByRole("button", { name: "Validar" }).click();
  await expectValidationFinished(page);
  await expect(page.getByText("Erro (")).toBeVisible();

  // 4) Selecionar um nó NÃO é mudança de conteúdo: o resultado permanece.
  await page.locator(".react-flow__node").first().click();
  await page.waitForTimeout(600);
  await expect(page.getByText("Erro (")).toBeVisible();

  const file = await screenshotScenario(page, "E2E-08-invalidacao");
  console.log(`[screenshot] ${file}`);
});
