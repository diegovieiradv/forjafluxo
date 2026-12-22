import { expect, test } from "@playwright/test";
import {
  canvas,
  expectCanvasAndValidationLayout,
  graphConnection,
  graphNode,
  loginViaUI,
  nodeByLabel,
  nodeConfig,
  openEditor,
  screenshotScenario,
  seedWorkflow,
  validationSection,
} from "./helpers";

/**
 * E2E-01 — Acesso ao editor.
 *
 * Sem sessão a rota privada redireciona para /login; com sessão válida o
 * editor carrega (título, canvas, biblioteca dos 4 tipos, seção de validação e
 * botão Salvar desabilitado sem alterações). Inclui a checagem B-1 (canvas com
 * dimensões > 0 e validação abaixo do canvas).
 */
test("E2E-01 — acesso ao editor: redireciona sem sessão e carrega com sessão válida", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger],
    [],
    "E2E-01 acesso ao editor",
  );

  // 1) Sem sessão: a rota privada não renderiza o editor.
  await page.goto(`/workflows/${seeded.workflowId}/editor`);
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Entrar", level: 1 })).toBeVisible();

  // 2) Com sessão: login real pela UI e abertura do editor.
  await loginViaUI(page, seeded.user);
  await openEditor(page, seeded.workflowId, 1);

  // Título do editor = nome do workflow criado para este teste.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(seeded.workflowName);

  // Biblioteca com os 4 tipos do catálogo.
  await expect(page.getByRole("button", { name: /^Adicionar / })).toHaveCount(4);

  // Seção de validação visível com o botão de ação.
  await expect(validationSection(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Validar" })).toBeEnabled();

  // Botão Salvar existe mas está desabilitado sem alterações pendentes.
  const saveButton = page.getByRole("button", { name: "Salvar" });
  await expect(saveButton).toBeVisible();
  await expect(saveButton).toBeDisabled();

  // Nó semeado presente no canvas.
  await expect(nodeByLabel(page, "Gatilho Manual")).toHaveCount(1);

  // B-1: canvas com dimensões > 0 e validação abaixo do canvas.
  await expectCanvasAndValidationLayout(page);
  const canvasBox = await canvas(page).boundingBox();
  expect(canvasBox).not.toBeNull();

  const file = await screenshotScenario(page, "E2E-01-editor-carregado");
  console.log(`[screenshot] ${file}`);
});
