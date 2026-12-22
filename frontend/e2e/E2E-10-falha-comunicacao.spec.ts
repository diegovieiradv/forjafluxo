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
 * E2E-10 — Falha de comunicação na validação (USO DE `page.route` — MOCK DE REDE).
 *
 * Segundo (e último) cenário com interceptação: primeiro `abort` (queda de
 * rede, status 0) e depois 500 do servidor. Nos dois casos a seção entra em
 * estado de erro com a mensagem amigável correspondente — sem derrubar o
 * editor.
 */
test("E2E-10 — falha de rede (abort) e erro 500 na validação mostram o estado de erro", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("https://exemplo.test/api"), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, http],
    [graphConnection(trigger, http)],
    "E2E-10 falha de comunicação",
  );

  // MOCK DE REDE (somente E2E-10): primeira validação abortada (queda real).
  await page.route("**/validate", (route) => route.abort("failed"));

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);

  await page.getByRole("button", { name: "Validar" }).click();
  await expect(page.getByText("Falha na validação")).toBeVisible();
  await expect(
    page.getByText("Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."),
  ).toBeVisible();
  await expect(successBanner(page)).toHaveCount(0);

  const fileAbort = await screenshotScenario(page, "E2E-10-falha-comunicacao");
  console.log(`[screenshot] ${fileAbort}`);

  // Segunda tentativa com o servidor devolvendo 500.
  await page.unroute("**/validate");
  await page.route("**/validate", (route) =>
    route.fulfill({ status: 500, contentType: "text/plain", body: "" }),
  );

  await page.getByRole("button", { name: "Validar" }).click();
  await expect(page.getByText("Falha na validação")).toBeVisible();
  await expect(
    page.getByText("O servidor encontrou um erro inesperado. Tente novamente em instantes."),
  ).toBeVisible();

  // O editor segue utilizável depois das falhas.
  await expect(page.locator(".react-flow__node")).toHaveCount(2);

  const file500 = await screenshotScenario(page, "E2E-10-falha-500");
  console.log(`[screenshot] ${file500}`);
});
