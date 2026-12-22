import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, FRONTEND_PORT } from "./e2e/env";

/**
 * Configuração da homologação E2E (Gate 4 — Prompt 15.2).
 *
 * - Projeto único: chromium (instalar com `npx playwright install chromium` se
 *   o navegador não estiver presente; nenhum outro navegador é instalado).
 * - `webServer` gerencia o FRONTEND em `next start` (build de produção — modo
 *   escolhido por estabilidade para E2E; o `npm run build` é feito uma vez
 *   antes da suíte). O BACKEND (Spring Boot) é subido manualmente em
 *   background pelo executor e desligado ao final.
 * - URLs/portas por variável de ambiente com defaults locais (ver `e2e/env.ts`).
 * - Trace/screenshot somente em falha; screenshots de cenário ficam em
 *   `e2e/artifacts/` (não versionado).
 * - Workers=1 e sem paralelismo: os cenários compartilham o mesmo backend.
 */
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1440, height: 900 },
    locale: "pt-BR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: "npm run start",
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
