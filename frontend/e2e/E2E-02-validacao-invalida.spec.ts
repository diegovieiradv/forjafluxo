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
 * E2E-02 — Validação com erro (grafo inválido).
 *
 * Grafo semeado com uma Requisição HTTP de URL fora do padrão http(s): o
 * backend responde `INVALID_URL` vinculado ao nó e a UI lista o erro.
 */
test("E2E-02 — validação de grafo inválido lista o erro retornado pelo backend", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("ftp://invalida"), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, http],
    [graphConnection(trigger, http)],
    "E2E-02 validação inválida",
  );

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);

  await page.getByRole("button", { name: "Validar" }).click();

  await expect(page.getByText("Erro (1)")).toBeVisible();
  await expect(page.getByText("INVALID_URL")).toBeVisible();
  await expect(page.getByText("Validação concluída sem erros.")).toHaveCount(0);

  const file = await screenshotScenario(page, "E2E-02-validacao-erros");
  console.log(`[screenshot] ${file}`);
});
