import { expect, test } from "@playwright/test";
import {
  expectCanvasAndValidationLayout,
  graphNode,
  loginAndOpenEditor,
  nodeConfig,
  screenshotScenario,
  seedWorkflow,
  validationSection,
} from "./helpers";

/**
 * E2E-12 — UI/acessibilidade do editor.
 *
 * Checagens: sem overflow horizontal (documento e body), canvas com dimensões
 * > 0 e seção de validação ABAIXO do canvas (B-1), canvas rotulado para
 * leitor de tela, heading da página e todo botão visível com nome acessível.
 */
test("E2E-12 — UI/a11y: overflow, layout B-1 e nomes acessíveis", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const seeded = await seedWorkflow(request, [trigger], [], "E2E-12 ui a11y");

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 1);

  // B-1: canvas com dimensões > 0 e seção de validação abaixo do canvas.
  await expectCanvasAndValidationLayout(page);

  // Sem overflow horizontal.
  const overflow = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.document, "documento não pode ter overflow horizontal").toBeLessThanOrEqual(1);
  expect(overflow.body, "body não pode ter overflow horizontal").toBeLessThanOrEqual(1);

  // Canvas rotulado para leitor de tela.
  await expect(page.locator('[aria-label="Canvas do editor de workflow"]')).toBeVisible();

  // Heading da página = nome do workflow.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(seeded.workflowName);

  // Seção de validação com título e ação.
  await expect(validationSection(page)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Validação do Workflow" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Validar" })).toBeEnabled();

  // Todo botão VISÍVEL tem nome acessível (texto, aria-label ou title).
  const unnamedButtons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("button"))
      .filter((button) => {
        const style = window.getComputedStyle(button);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const name = (
          button.getAttribute("aria-label") ||
          button.getAttribute("title") ||
          button.textContent ||
          ""
        ).trim();
        return name === "";
      })
      .map((button) => button.outerHTML.slice(0, 160));
  });
  expect(unnamedButtons, "botões visíveis sem nome acessível").toEqual([]);

  const file = await screenshotScenario(page, "E2E-12-ui-a11y");
  console.log(`[screenshot] ${file}`);
});
