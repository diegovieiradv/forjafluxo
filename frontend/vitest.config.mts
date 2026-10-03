import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    // Mesmo alias do tsconfig (`"@/*": ["./*"]`), porém ancorado neste arquivo:
    // `__dirname` não existe em ESM/Vite.
    // Regex `^@\/` evita sequestrar imports como `@playwright/test`.
    alias: [{ find: /^@\//, replacement: `${join(root, "/")}` }],
  },
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts", "components/**/*.test.ts", "app/**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
    // Base URL da API para os testes de camada HTTP (nunca é chamada de verdade).
    env: {
      NEXT_PUBLIC_API_URL: "http://api.test",
    },
  },
});
