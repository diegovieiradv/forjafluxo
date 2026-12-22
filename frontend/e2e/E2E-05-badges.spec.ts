import { expect, test } from "@playwright/test";
import {
  graphConnection,
  graphNode,
  loginAndOpenEditor,
  nodeByLabel,
  nodeConfig,
  screenshotScenario,
  seedWorkflow,
} from "./helpers";

/**
 * E2E-05 — Badges de validação nos nós do canvas.
 *
 * `MISSING_FIELD` é vinculado ao nó da Condição: o card ganha o badge vermelho
 * "1 erro"; o gatilho, sem issues, não ganha badge nenhum.
 */
test("E2E-05 — badge de erro aparece só no nó com issue vinculada", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const condition = graphNode("condition", nodeConfig.condition(""), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, condition],
    [graphConnection(trigger, condition)],
    "E2E-05 badges",
  );

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);

  await page.getByRole("button", { name: "Validar" }).click();

  // Lista de erros mostra o código vinculado ao nó da condição.
  await expect(page.getByText("Erro (1)")).toBeVisible();
  await expect(page.getByText("MISSING_FIELD")).toBeVisible();

  // Nó com issue: badge vermelho com o contador (title = "1 erro").
  const conditionNode = nodeByLabel(page, "Condição");
  await expect(conditionNode.locator('[title="1 erro"]')).toBeVisible();

  // Nó sem issue: nenhum badge de erro/aviso.
  const triggerNode = nodeByLabel(page, "Gatilho Manual");
  await expect(triggerNode.locator('[title*="erro"], [title*="aviso"]')).toHaveCount(0);

  const file = await screenshotScenario(page, "E2E-05-badge-erro");
  console.log(`[screenshot] ${file}`);
});
