import { expect, test } from "@playwright/test";
import {
  expectCanvasAndValidationLayout,
  expectValidationFinished,
  getGraphApi,
  graphConnection,
  graphNode,
  loginAndOpenEditor,
  nodeConfig,
  screenshotScenario,
  seedWorkflow,
} from "./helpers";

/**
 * E2E-07 — Validar NÃO grava.
 *
 * A validação é uma chamada POST /validate que não altera a versão: com uma
 * alteração pendente no editor (nó adicionado pela biblioteca, que nasce órfão
 * e sem config → backend responde ERRO), nenhum POST /graph (save) pode ter
 * sido emitido, o grafo no servidor deve continuar idêntico ao semeado e o
 * reload deve exibir o grafo original.
 */
test("E2E-07 — validação sem save: nenhum POST /graph e o servidor inalterado", async ({
  page,
  request,
}) => {
  const trigger = graphNode("manualTrigger", nodeConfig.manualTrigger(), 80, 80);
  const http = graphNode("httpRequest", nodeConfig.httpRequest("https://exemplo.test/api"), 380, 80);
  const seeded = await seedWorkflow(
    request,
    [trigger, http],
    [graphConnection(trigger, http)],
    "E2E-07 validação sem save",
  );

  // Captura qualquer gravação de grafo disparada pelo navegador.
  const saveRequests: string[] = [];
  page.on("request", (req) => {
    if (
      req.method() === "POST" &&
      /\/versions\/[^/]+\/graph$/.test(new URL(req.url()).pathname)
    ) {
      saveRequests.push(req.url());
    }
  });

  await loginAndOpenEditor(page, seeded.user, seeded.workflowId, 2);

  // Requisito B-1: canvas com dimensões > 0 e validação abaixo dele.
  await expectCanvasAndValidationLayout(page);

  // Alteração real de conteúdo: o editor fica "não salvo".
  await page.getByRole("button", { name: "Adicionar Condição" }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(3);
  await expect(page.getByText("Alterações não salvas")).toBeVisible();

  // Valida o grafo atual (com a alteração pendente). O nó novo nasce órfão e
  // sem config, então o backend responde com erro — o ponto é a validação
  // TER terminado sem disparar gravação alguma.
  await page.getByRole("button", { name: "Validar" }).click();
  await expectValidationFinished(page);
  await expect(page.getByText("Erro (")).toBeVisible();
  await expect(page.getByText("ORPHAN_NODE")).toBeVisible();

  // Janela de tolerância para eventual save atrasado/automático indevido.
  await page.waitForTimeout(800);

  expect(saveRequests, "validação não pode disparar gravação de grafo").toHaveLength(0);

  // O servidor continua com o grafo semeado (2 nós): nada foi persistido.
  const serverGraph = await getGraphApi(
    request,
    seeded.token,
    seeded.workflowId,
    seeded.versionId,
  );
  expect(serverGraph.nodes).toHaveLength(2);
  expect(serverGraph.connections).toHaveLength(1);

  const file = await screenshotScenario(page, "E2E-07-validacao-sem-salvar");
  console.log(`[screenshot] ${file}`);

  // Reload: o editor recarrega o grafo ORIGINAL do servidor (2 nós / 1
  // conexão) — prova de que a validação não gravou nada.
  await page.reload();
  await expect(page.locator(".react-flow")).toBeVisible();
  await expect(page.locator(".react-flow__node")).toHaveCount(2);
  await expectCanvasAndValidationLayout(page);
});
