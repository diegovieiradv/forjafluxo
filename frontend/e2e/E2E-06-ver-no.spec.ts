import { expect, test } from "@playwright/test";
import {
  canvas,
  createVersionApi,
  createWorkflowApi,
  graphConnection,
  graphNode,
  loginAndOpenEditor,
  nodeByLabel,
  nodeConfig,
  openEditor,
  screenshotScenario,
  saveGraphApi,
  seedWorkflow,
  uniqueSuffix,
} from "./helpers";

/**
 * E2E-06 — Navegação "Ver nó".
 *
 * A) Issue com `nodeId`: o botão "Ver nó" seleciona e centraliza o nó alvo
 *    (assert de seleção + nó contido no canvas).
 * B) Issue sem `nodeId` (grafo vazio → `EMPTY_GRAPH`): não há alvo para
 *    navegar, então a UI não renderiza o botão "Ver nó".
 */
test("E2E-06 — 'Ver nó' seleciona/centraliza o nó; sem nodeId não há botão", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("ftp://invalida"), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, http],
    [graphConnection(trigger, http)],
    "E2E-06 ver nó",
  );

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);
  await page.getByRole("button", { name: "Validar" }).click();

  await expect(page.getByText("Erro (1)")).toBeVisible();
  const navigateButton = page.getByRole("button", { name: "Ver nó" });
  await expect(navigateButton).toHaveCount(1);

  await navigateButton.click();

  // Nó alvo selecionado (classe `selected` do React Flow).
  const targetNode = nodeByLabel(page, "Requisição HTTP");
  await expect(targetNode).toHaveClass(/selected/);

  // fitView anima por ~300ms: espera assentar antes de medir a geometria.
  await page.waitForTimeout(600);

  // Nó centralizado/visível dentro do canvas.
  const canvasBox = await canvas(page).boundingBox();
  const nodeBox = await targetNode.boundingBox();
  expect(canvasBox).not.toBeNull();
  expect(nodeBox).not.toBeNull();
  expect(nodeBox!.x).toBeGreaterThanOrEqual(canvasBox!.x - 1);
  expect(nodeBox!.y).toBeGreaterThanOrEqual(canvasBox!.y - 1);
  expect(nodeBox!.x + nodeBox!.width).toBeLessThanOrEqual(
    canvasBox!.x + canvasBox!.width + 1,
  );
  expect(nodeBox!.y + nodeBox!.height).toBeLessThanOrEqual(
    canvasBox!.y + canvasBox!.height + 1,
  );

  const fileA = await screenshotScenario(page, "E2E-06-ver-no");
  console.log(`[screenshot] ${fileA}`);

  // --- B) issue sem nodeId: grafo vazio na MESMA sessão do usuário de teste.
  const emptyWorkflowId = await createWorkflowApi(
    request,
    seeded.token,
    `E2E-06 sem nodeId ${uniqueSuffix()}`,
  );
  const emptyVersionId = await createVersionApi(request, seeded.token, emptyWorkflowId);
  await saveGraphApi(request, seeded.token, emptyWorkflowId, emptyVersionId, {
    workflowVersionId: emptyVersionId,
    nodes: [],
    connections: [],
  });

  await openEditor(page, emptyWorkflowId, 0);
  await page.getByRole("button", { name: "Validar" }).click();

  await expect(page.getByText("Erro (1)")).toBeVisible();
  await expect(page.getByText("EMPTY_GRAPH")).toBeVisible();
  // Sem nodeId não há alvo para navegar: o botão não existe no DOM.
  await expect(page.getByRole("button", { name: "Ver nó" })).toHaveCount(0);

  const fileB = await screenshotScenario(page, "E2E-06-sem-nodeId");
  console.log(`[screenshot] ${fileB}`);
});
