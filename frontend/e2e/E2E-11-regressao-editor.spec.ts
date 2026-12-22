import { expect, test } from "@playwright/test";
import {
  loginAndOpenEditor,
  nodeByLabel,
  screenshotScenario,
  seedWorkflow,
} from "./helpers";

/**
 * E2E-11 — Regressão do editor com interações REAIS de mouse.
 *
 * Fluxo completo no navegador (sem mock de rede): adicionar nós pela
 * biblioteca → arrastar um nó com o mouse → conectar dois handles arrastando
 * do source para o target → salvar pelo botão do cabeçalho → recarregar a
 * página e conferir que nó e conexão persistiram.
 */
test("E2E-11 — arraste real, conexão real de handles, save e reload preservam o grafo", async ({
  page,
  request,
}) => {
  const seeded = await seedWorkflow(request, [], [], "E2E-11 regressão");

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 0);

  // --- Nós reais adicionados pela biblioteca.
  await page.getByRole("button", { name: "Adicionar Gatilho Manual" }).click();
  await page.getByRole("button", { name: "Adicionar Requisição HTTP" }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(2);

  // O fitView anima (~200ms) ao contar nós novos: deixa assentar antes de medir.
  await page.waitForTimeout(700);

  // --- 1) Arraste REAL do nó (mouse pressionado e movido).
  const triggerNode = nodeByLabel(page, "Gatilho Manual");
  const before = await triggerNode.boundingBox();
  expect(before, "nó de gatilho deveria ter caixa visível").not.toBeNull();

  const startX = before!.x + before!.width / 2;
  const startY = before!.y + before!.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 140, startY + 90, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(300);

  const after = await triggerNode.boundingBox();
  expect(after, "não deveria sumir após o arraste").not.toBeNull();
  expect(after!.x - before!.x, "nó deve ter se movido na horizontal").toBeGreaterThan(60);
  expect(after!.y - before!.y, "nó deve ter se movido na vertical").toBeGreaterThan(40);

  // --- 2) Conexão REAL entre handles (source → target).
  const httpNode = nodeByLabel(page, "Requisição HTTP");
  const sourceHandle = triggerNode.locator('.react-flow__handle[data-handleid="out"]');
  const targetHandle = httpNode.locator('.react-flow__handle[data-handleid="in"]');

  const sourceBox = await sourceHandle.boundingBox();
  const targetBox = await targetHandle.boundingBox();
  expect(sourceBox, "handle de saída deveria ser visível").not.toBeNull();
  expect(targetBox, "handle de entrada deveria ser visível").not.toBeNull();

  const fromX = sourceBox!.x + sourceBox!.width / 2;
  const fromY = sourceBox!.y + sourceBox!.height / 2;
  const toX = targetBox!.x + targetBox!.width / 2;
  const toY = targetBox!.y + targetBox!.height / 2;

  await page.mouse.move(fromX, fromY);
  await page.mouse.down();
  await page.mouse.move(fromX + 15, fromY + 15, { steps: 3 });
  await page.mouse.move(toX, toY, { steps: 14 });
  await page.mouse.up();

  await expect(page.locator(".react-flow__edge")).toHaveCount(1);
  await expect(page.getByText("Alterações não salvas")).toBeVisible();

  // --- 3) Salvar pelo botão do cabeçalho (POST /graph real, sem mock).
  const saveButton = page.getByRole("button", { name: "Salvar" });
  await expect(saveButton).toBeEnabled();
  const [saveResponse] = await Promise.all([
    page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        /\/versions\/[^/]+\/graph$/.test(new URL(response.url()).pathname),
    ),
    saveButton.click(),
  ]);
  expect(saveResponse.ok(), "save do grafo deve ser 2xx").toBeTruthy();
  await expect(page.getByText("Salvo", { exact: true })).toBeVisible();
  await expect(page.getByText("Alterações não salvas")).toHaveCount(0);

  const fileSaved = await screenshotScenario(page, "E2E-11-editor-salvo");
  console.log(`[screenshot] ${fileSaved}`);

  // --- 4) Reload: nó e conexão vêm do servidor.
  await page.reload();
  await expect(page.locator(".react-flow")).toBeVisible();
  await expect(page.locator(".react-flow__node")).toHaveCount(2);
  await expect(page.locator(".react-flow__edge")).toHaveCount(1);
  await expect(nodeByLabel(page, "Gatilho Manual")).toHaveCount(1);
  await expect(nodeByLabel(page, "Requisição HTTP")).toHaveCount(1);
  await expect(page.getByText("Alterações não salvas")).toHaveCount(0);

  const fileReloaded = await screenshotScenario(page, "E2E-11-editor-recarregado");
  console.log(`[screenshot] ${fileReloaded}`);
});
