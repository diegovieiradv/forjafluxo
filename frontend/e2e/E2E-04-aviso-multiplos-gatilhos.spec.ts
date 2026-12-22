import { expect, test } from "@playwright/test";
import {
  graphConnection,
  graphNode,
  loginAndOpenEditor,
  nodeConfig,
  screenshotScenario,
  seedWorkflow,
} from "./helpers";

/**
 * E2E-04 — Aviso de múltiplos gatilhos (WARNING).
 *
 * Grafo com dois gatilhos (manual + webhook) alimentando a mesma ação: o
 * backend devolve o aviso `MULTIPLE_TRIGGERS` (severity WARNING, sem nodeId) e
 * a UI exibe o bloco de avisos sem bloco de erros.
 */
test("E2E-04 — dois gatilhos geram o aviso MULTIPLE_TRIGGERS na UI", async ({
  page,
  request,
}) => {
  const manual = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const webhook = graphNode("webhookTrigger", nodeConfig.webhookTrigger(), 80, 260);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("https://exemplo.test/api"), 400, 160);
  const seeded = await seedWorkflow(
    request,
    [manual, webhook, http],
    [graphConnection(manual, http), graphConnection(webhook, http)],
    "E2E-04 múltiplos gatilhos",
  );

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 3);

  await page.getByRole("button", { name: "Validar" }).click();

  await expect(page.getByText("Aviso (1)")).toBeVisible();
  await expect(page.getByText("MULTIPLE_TRIGGERS")).toBeVisible();
  // Só aviso: nenhuma ERROR deve aparecer neste grafo.
  await expect(page.getByText("Erro (")).toHaveCount(0);

  const file = await screenshotScenario(page, "E2E-04-aviso-multiplos-gatilhos");
  console.log(`[screenshot] ${file}`);
});
