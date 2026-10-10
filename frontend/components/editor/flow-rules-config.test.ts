import { describe, expect, it } from "vitest";
import {
  createNode,
  getDefaultConfig,
  updateNodeConfig,
  validateConditionConfig,
  validateHttpRequestConfig,
  validateManualTriggerConfig,
  validateNodeConfig,
  validateWebhookTriggerConfig,
} from "./flow-rules";
import {
  DEFAULT_TIMEOUT_MS,
  FLOW_NODE_CATALOG,
  FLOW_NODE_TYPES,
  MAX_FIELD_LENGTH,
  MAX_HEADER_COUNT,
  MAX_TIMEOUT_MS,
  MAX_VALUE_LENGTH,
  type FlowNode,
  type FlowNodeType,
  type HttpMethod,
} from "./flow-node-types";

function configuredNode(id: string, type: FlowNodeType): FlowNode {
  return { id, type, position: { x: 0, y: 0 }, data: getDefaultConfig(type) };
}

/**
 * Fixture propositalmente inválida: o literal não pertence ao union, então o
 * cast duplo é o caminho para testar a trava de runtime.
 */
function invalidMethod(value: string): HttpMethod {
  return value as unknown as HttpMethod;
}

/** String repetida para estourar limites de tamanho sem depender do valor exato. */
function repeat(char: string, times: number): string {
  return char.repeat(times);
}

describe("getDefaultConfig", () => {
  it("usa o rótulo do catálogo como nome inicial, em todo tipo", () => {
    for (const type of FLOW_NODE_TYPES) {
      expect(getDefaultConfig(type).label).toBe(FLOW_NODE_CATALOG[type].label);
    }
  });

  it("carrega o discriminador que identifica o tipo nos dados", () => {
    for (const type of FLOW_NODE_TYPES) {
      expect(getDefaultConfig(type).type).toBe(type);
    }
  });

  it("preenche os padrões da requisição HTTP", () => {
    const config = getDefaultConfig("httpRequest");

    expect(config).toEqual({
      type: "httpRequest",
      label: FLOW_NODE_CATALOG.httpRequest.label,
      url: "",
      httpMethod: "GET",
      timeoutMs: DEFAULT_TIMEOUT_MS,
      headers: [],
    });
    expect(config.timeoutMs).toBe(30_000);
  });

  it("escolhe POST como método inicial do webhook e equals para a condição", () => {
    expect(getDefaultConfig("webhookTrigger").httpMethod).toBe("POST");

    const condition = getDefaultConfig("condition");
    expect(condition.operator).toBe("equals");
    expect(condition.field).toBe("");
    expect(condition.value).toBe("");
  });

  it("entrega headers novos a cada chamada (nunca compartilha o array)", () => {
    const first = getDefaultConfig("httpRequest");
    first.headers.push({ key: "X-Teste", value: "1" });

    const second = getDefaultConfig("httpRequest");

    expect(second.headers).toEqual([]);
    expect(second.headers).not.toBe(first.headers);
  });

  it("cria objetos independentes entre chamadas", () => {
    const first = getDefaultConfig("condition");
    first.field = "status";

    expect(getDefaultConfig("condition").field).toBe("");
  });
});

describe("createNode com configuração inicial", () => {
  it("espelha o tipo do nó nos dados e traz a configuração completa", () => {
    const created = createNode("httpRequest", { x: 0, y: 0 }, "n-http");

    expect(created.data.type).toBe("httpRequest");
    expect(created.data).toEqual(getDefaultConfig("httpRequest"));
  });
});

describe("updateNodeConfig", () => {
  it("atualiza só o nó pedido e preserva a referência dos demais", () => {
    const target = configuredNode("a", "httpRequest");
    const other = configuredNode("b", "condition");
    const nodes = [target, other];

    const result = updateNodeConfig(nodes, "a", { url: "https://api.exemplo.com" });

    expect(result).not.toBe(nodes);
    expect(result[0].data).toEqual({ ...getDefaultConfig("httpRequest"), url: "https://api.exemplo.com" });
    expect(result[1]).toBe(other);
    // Imutável: a entrada continua com o valor antigo.
    expect(target.data).toEqual(getDefaultConfig("httpRequest"));
  });

  it("mescla o patch sem apagar os campos que ele não menciona", () => {
    const nodes = [configuredNode("a", "httpRequest")];

    const result = updateNodeConfig(nodes, "a", { timeoutMs: 5_000 });

    expect(result[0].data).toEqual({
      ...getDefaultConfig("httpRequest"),
      timeoutMs: 5_000,
    });
  });

  it("substitui os headers recebidos no patch", () => {
    const nodes = [configuredNode("a", "httpRequest")];

    const result = updateNodeConfig(nodes, "a", {
      headers: [
        { key: "Content-Type", value: "application/json" },
        { key: "X-Cliente", value: "flowforge" },
      ],
    });

    expect(result[0].data).toEqual({
      ...getDefaultConfig("httpRequest"),
      headers: [
        { key: "Content-Type", value: "application/json" },
        { key: "X-Cliente", value: "flowforge" },
      ],
    });
  });

  it("devolve o MESMO array quando o id não existe", () => {
    const nodes = [configuredNode("a", "condition")];

    const result = updateNodeConfig(nodes, "fantasma", { field: "status" });

    expect(result).toBe(nodes);
  });

  it("não altera o nó de outro tipo por engano", () => {
    const nodes = [configuredNode("a", "manualTrigger"), configuredNode("b", "condition")];

    const result = updateNodeConfig(nodes, "b", { field: "total" });

    expect(result[0].data).toEqual(getDefaultConfig("manualTrigger"));
    expect(result[1].data).toEqual({ ...getDefaultConfig("condition"), field: "total" });
  });
});

describe("validateNodeConfig — Gatilho Manual", () => {
  it("aprova a configuração padrão", () => {
    expect(validateNodeConfig(getDefaultConfig("manualTrigger"))).toEqual({ ok: true });
  });

  it("reprova nome vazio ou só com espaços", () => {
    expect(validateNodeConfig({ type: "manualTrigger", label: "" })).toEqual({
      ok: false,
      errors: { label: "Informe um nome para exibir." },
    });
    expect(validateNodeConfig({ type: "manualTrigger", label: "   " })).toEqual({
      ok: false,
      errors: { label: "Informe um nome para exibir." },
    });
  });

  it("reprova nome acima do limite e descrição acima do limite", () => {
    const result = validateNodeConfig({
      type: "manualTrigger",
      label: repeat("a", MAX_FIELD_LENGTH + 1),
      description: repeat("d", MAX_VALUE_LENGTH + 1),
    });

    expect(result).toEqual({
      ok: false,
      errors: {
        label: `O nome deve ter no máximo ${MAX_FIELD_LENGTH} caracteres.`,
        description: `A descrição deve ter no máximo ${MAX_VALUE_LENGTH} caracteres.`,
      },
    });
  });

  it("aceita nome e descrição exatamente no limite", () => {
    expect(
      validateNodeConfig({
        type: "manualTrigger",
        label: repeat("a", MAX_FIELD_LENGTH),
        description: repeat("d", MAX_VALUE_LENGTH),
      }),
    ).toEqual({ ok: true });
  });
});

describe("validateNodeConfig — Gatilho Webhook", () => {
  it("aprova a configuração padrão (método POST)", () => {
    expect(validateNodeConfig(getDefaultConfig("webhookTrigger"))).toEqual({ ok: true });
  });

  it("reprova método fora da lista oficial", () => {
    const result = validateNodeConfig({
      ...getDefaultConfig("webhookTrigger"),
      httpMethod: invalidMethod("FETCH"),
    });

    expect(result).toEqual({
      ok: false,
      errors: { httpMethod: "Selecione um método HTTP válido." },
    });
  });

  it("acumula erro de nome e de método no mesmo resultado", () => {
    const result = validateNodeConfig({
      type: "webhookTrigger",
      label: "",
      httpMethod: invalidMethod("HEAD"),
    });

    expect(result).toEqual({
      ok: false,
      errors: {
        label: "Informe um nome para exibir.",
        httpMethod: "Selecione um método HTTP válido.",
      },
    });
  });
});

describe("validateNodeConfig — Requisição HTTP", () => {
  it("aprova a configuração padrão (URL vazia é opcional)", () => {
    expect(validateNodeConfig(getDefaultConfig("httpRequest"))).toEqual({ ok: true });
  });

  it("aceita URLs com http:// e https://, sem diferenciar maiúsculas", () => {
    for (const url of ["https://api.exemplo.com", "http://localhost:8080", "HTTPS://X.COM"]) {
      expect(validateNodeConfig({ ...getDefaultConfig("httpRequest"), url })).toEqual({
        ok: true,
      });
    }
  });

  it("reprova URL sem esquema http(s)", () => {
    const result = validateNodeConfig({ ...getDefaultConfig("httpRequest"), url: "api.exemplo.com" });

    expect(result).toEqual({
      ok: false,
      errors: { url: "A URL deve começar com http:// ou https://." },
    });
  });

  it("reprova timeout zero, negativo, fracionário ou acima do máximo", () => {
    for (const timeoutMs of [0, -1, 1.5, MAX_TIMEOUT_MS + 1, Number.NaN]) {
      const result = validateNodeConfig({
        ...getDefaultConfig("httpRequest"),
        timeoutMs,
      });

      expect(result).toEqual({
        ok: false,
        errors: {
          timeoutMs: `O timeout deve ser um número inteiro entre 1 e ${MAX_TIMEOUT_MS} ms.`,
        },
      });
    }
  });

  it("aceita timeout no mínimo e no máximo", () => {
    expect(
      validateNodeConfig({ ...getDefaultConfig("httpRequest"), timeoutMs: 1 }),
    ).toEqual({ ok: true });
    expect(
      validateNodeConfig({ ...getDefaultConfig("httpRequest"), timeoutMs: MAX_TIMEOUT_MS }),
    ).toEqual({ ok: true });
  });

  it("reprova acima do máximo de headers, sem checar linhas individuais", () => {
    const headers = Array.from({ length: MAX_HEADER_COUNT + 1 }, (_, index) => ({
      key: `K${index}`,
      value: `V${index}`,
    }));

    const result = validateNodeConfig({ ...getDefaultConfig("httpRequest"), headers });

    expect(result).toEqual({
      ok: false,
      errors: { headers: `O número máximo de headers é ${MAX_HEADER_COUNT}.` },
    });
  });

  it("reprova linha de header sem chave quando há valor", () => {
    const result = validateNodeConfig({
      ...getDefaultConfig("httpRequest"),
      headers: [
        { key: "X-Ok", value: "1" },
        { key: "   ", value: " órfão" },
      ],
    });

    expect(result).toEqual({
      ok: false,
      errors: { "headers.1.key": "Informe a chave do header quando houver valor." },
    });
  });

  it("aceita linha de header totalmente vazia (rascunho)", () => {
    expect(
      validateNodeConfig({
        ...getDefaultConfig("httpRequest"),
        headers: [{ key: "", value: "" }],
      }),
    ).toEqual({ ok: true });
  });

  it("acumula erros de campos diferentes", () => {
    const result = validateNodeConfig({
      type: "httpRequest",
      label: "",
      url: "ftp://exemplo.com",
      httpMethod: invalidMethod("FETCH"),
      timeoutMs: 0,
      headers: [],
    });

    expect(result).toEqual({
      ok: false,
      errors: {
        label: "Informe um nome para exibir.",
        url: "A URL deve começar com http:// ou https://.",
        httpMethod: "Selecione um método HTTP válido.",
        timeoutMs: `O timeout deve ser um número inteiro entre 1 e ${MAX_TIMEOUT_MS} ms.`,
      },
    });
  });
});

describe("validateNodeConfig — Condição", () => {
  it("aprova a configuração padrão (valor vazio é permitido)", () => {
    expect(validateNodeConfig({ ...getDefaultConfig("condition"), field: "status" })).toEqual({
      ok: true,
    });
  });

  it("reprova campo vazio", () => {
    const result = validateNodeConfig(getDefaultConfig("condition"));

    expect(result).toEqual({
      ok: false,
      errors: { field: "Informe o campo a avaliar." },
    });
  });

  it("reprova operador fora da lista oficial", () => {
    const result = validateNodeConfig({
      ...getDefaultConfig("condition"),
      field: "status",
      operator: "matches" as never,
    });

    expect(result).toEqual({
      ok: false,
      errors: { operator: "Selecione um operador válido." },
    });
  });
});

describe("validadores individuais (aceitam entrada bruta do formulário)", () => {
  it("rejeita enum crudo sem exigir cast do chamador", () => {
    expect(
      validateWebhookTriggerConfig({ type: "webhookTrigger", label: "W", httpMethod: "FETCH" }),
    ).toEqual({ httpMethod: "Selecione um método HTTP válido." });

    expect(
      validateConditionConfig({
        type: "condition",
        label: "C",
        field: "status",
        operator: "matches",
        value: "",
      }),
    ).toEqual({ operator: "Selecione um operador válido." });
  });

  it("validam apenas as regras do próprio tipo", () => {
    expect(validateManualTriggerConfig({ type: "manualTrigger", label: "Ok" })).toEqual({});

    expect(
      validateHttpRequestConfig({
        type: "httpRequest",
        label: "Ok",
        url: "",
        httpMethod: "PATCH",
        timeoutMs: DEFAULT_TIMEOUT_MS,
        headers: [],
      }),
    ).toEqual({});
  });
});
