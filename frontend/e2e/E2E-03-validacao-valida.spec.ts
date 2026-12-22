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
 * E2E-03 — Validação válida (grafo correto).
 *
 * Gatilho Manual → Requisição HTTP com URL http(s), método e timeout válidos:
 * o backend responde sem erros nem avisos e a UI mostra o estado de sucesso.
 */
test("E2E-03 — validação de grafo válido conclui sem erros", async ({ page, request }) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("https://exemplo.test/api"), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, http],
    [graphConnection(trigger, http)],
    "E2E-03 validação válida",
  );

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);

  await page.getByRole("button", { name: "Validar" }).click();

  await expect(successBanner(page)).toBeVisible();
  await expect(page.getByText("Erro (")).toHaveCount(0);
  await expect(page.getByText("Aviso (")).toHaveCount(0);

  const file = await screenshotScenario(page, "E2E-03-validacao-sem-erros");
  console.log(`[screenshot] ${file}`);
});
