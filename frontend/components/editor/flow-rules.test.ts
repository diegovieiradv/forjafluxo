import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  createEdgeId,
  createInitialGraph,
  createNode,
  describeRemoval,
  getDefaultConfig,
  nextNodePosition,
  removeElements,
  validateConnection,
} from "./flow-rules";
import {
  CONNECTION_COMPATIBILITY,
  FLOW_NODE_CATALOG,
  FLOW_NODE_TYPES,
  HANDLE_IN,
  HANDLE_OUT,
  type FlowEdge,
  type FlowNode,
  type FlowNodeType,
} from "./flow-node-types";

function node(id: string, type: FlowNodeType): FlowNode {
  // `data` é a union discriminada desde o GATE 4: o default do tipo é o fixture.
  return { id, type, position: { x: 0, y: 0 }, data: getDefaultConfig(type) };
}

function edge(source: string, target: string): FlowEdge {
  return {
    id: `e_${source}_${target}`,
    source,
    target,
    sourceHandle: HANDLE_OUT,
    targetHandle: HANDLE_IN,
  };
}

describe("createNode", () => {
  it("cria o nó do catálogo já selecionado", () => {
    const created = createNode("httpRequest", { x: 120, y: 40 });

    expect(created.type).toBe("httpRequest");
    expect(created.data.label).toBe(FLOW_NODE_CATALOG.httpRequest.label);
    expect(created.selected).toBe(true);
    expect(created.position).toEqual({ x: 120, y: 40 });
  });

  it("gera id único quando nenhum é informado", () => {
    const first = createNode("condition", { x: 0, y: 0 });
    const second = createNode("condition", { x: 0, y: 0 });

    expect(first.id).not.toBe(second.id);
    expect(first.id.length).toBeGreaterThan(0);
  });

  it("usa o id informado quando existe", () => {
    expect(createNode("manualTrigger", { x: 1, y: 2 }, "n-1").id).toBe("n-1");
  });
});

describe("nextNodePosition", () => {
  it("inicia no canto superior esquerdo", () => {
    expect(nextNodePosition(0)).toEqual({ x: 80, y: 80 });
  });

  it("avança na horizontal na mesma linha", () => {
    expect(nextNodePosition(4)).toEqual({ x: 80 + 4 * 260, y: 80 });
  });

  it("quebra a linha a cada cinco nós", () => {
    expect(nextNodePosition(5)).toEqual({ x: 80, y: 80 + 160 });
    expect(nextNodePosition(11)).toEqual({ x: 80 + 1 * 260, y: 80 + 2 * 160 });
  });
});

describe("createEdgeId", () => {
  it("é determinístico para o mesmo par", () => {
    expect(createEdgeId("a", HANDLE_OUT, "b", HANDLE_IN)).toBe(
      createEdgeId("a", HANDLE_OUT, "b", HANDLE_IN),
    );
  });

  it("trata handle ausente e nulo de forma idêntica", () => {
    expect(createEdgeId("a", undefined, "b", null)).toBe(createEdgeId("a", null, "b", undefined));
  });
});

describe("validateConnection", () => {
  const nodes: FlowNode[] = [
    node("trigger", "manualTrigger"),
    node("webhook", "webhookTrigger"),
    node("http", "httpRequest"),
    node("cond", "condition"),
  ];
  const validEdge = edge("trigger", "http");

  it("aceita uma conexão compatível", () => {
    expect(validateConnection(validEdge, nodes, [])).toEqual({ ok: true });
    expect(
      validateConnection(
        { source: "http", target: "cond", sourceHandle: HANDLE_OUT, targetHandle: HANDLE_IN },
        nodes,
        [],
      ),
    ).toEqual({ ok: true });
  });

  it("rejeita autoconexão", () => {
    expect(
      validateConnection(
        { source: "http", target: "http", sourceHandle: HANDLE_OUT, targetHandle: HANDLE_IN },
        nodes,
        [],
      ),
    ).toEqual({ ok: false, reason: "Não é possível conectar um nó a ele mesmo." });
  });

  it("rejeita conexão já existente", () => {
    expect(validateConnection(validEdge, nodes, [validEdge])).toEqual({
      ok: false,
      reason: "Esta conexão já existe.",
    });
  });

  it("não considera duplicidade quando os handles diferem", () => {
    const other = { ...validEdge, sourceHandle: "alt" };

    expect(validateConnection(other, nodes, [validEdge])).toEqual({ ok: true });
  });

  it("rejeita quando origem ou destino não existe", () => {
    expect(
      validateConnection(
        { source: "trigger", target: "ghost", sourceHandle: HANDLE_OUT, targetHandle: HANDLE_IN },
        nodes,
        [],
      ),
    ).toEqual({ ok: false, reason: "Nó de origem ou destino não encontrado." });
  });

  it("rejeita conexão que entra num gatilho", () => {
    expect(
      validateConnection(
        { source: "http", target: "webhook", sourceHandle: HANDLE_OUT, targetHandle: HANDLE_IN },
        nodes,
        [],
      ),
    ).toEqual({ ok: false, reason: "Gatilhos não recebem conexões de entrada." });
  });

  it("rejeita tipos fora da matriz de compatibilidade", () => {
    // Tipo desconhecido: a matriz não autoriza nada que não esteja declarado.
    // `as unknown` é proposital — o type não existe no union do catálogo.
    const unknown = { ...node("odd", "httpRequest"), type: "desconhecido" } as unknown as FlowNode;

    expect(
      validateConnection(
        { source: "http", target: "odd", sourceHandle: HANDLE_OUT, targetHandle: HANDLE_IN },
        [...nodes, unknown],
        [],
      ),
    ).toEqual({ ok: false, reason: "Estes tipos não podem ser conectados." });
  });

  it("rejeita origem com tipo desconhecido", () => {
    // Trava do narrowing: sem cast e sem depender do lookup da matriz, o tipo
    // fora do catálogo continua rejeitado pelo mesmo motivo.
    const unknown = { ...node("odd", "httpRequest"), type: "desconhecido" } as unknown as FlowNode;

    expect(
      validateConnection(
        { source: "odd", target: "cond", sourceHandle: HANDLE_OUT, targetHandle: HANDLE_IN },
        [...nodes, unknown],
        [],
      ),
    ).toEqual({ ok: false, reason: "Estes tipos não podem ser conectados." });
  });
});

describe("removeElements", () => {
  it("remove o nó, as arestas incidentes e as arestas pedidas", () => {
    const nodes = [node("a", "manualTrigger"), node("b", "httpRequest"), node("c", "condition")];
    const edges = [edge("a", "b"), edge("b", "c"), edge("a", "c")];

    const result = removeElements({ nodeIds: ["b"], edgeIds: [edges[2].id] }, nodes, edges);

    expect(result.nodes.map((item) => item.id)).toEqual(["a", "c"]);
    // "a-b" e "b-c" caem junto com o nó; a aresta "a-c" foi pedida explicitamente.
    expect(result.edges).toEqual([]);
  });

  it("não altera as entradas recebidas", () => {
    const nodes = [node("a", "manualTrigger"), node("b", "httpRequest")];
    const edges = [edge("a", "b")];

    removeElements({ nodeIds: ["a"], edgeIds: [] }, nodes, edges);

    expect(nodes).toHaveLength(2);
    expect(edges).toHaveLength(1);
  });

  it("remove arestas apontadas de volta para o nó", () => {
    const nodes = [node("a", "manualTrigger"), node("b", "httpRequest")];
    const edges = [edge("b", "a")];

    const result = removeElements({ nodeIds: ["b"], edgeIds: [] }, nodes, edges);

    expect(result.edges).toEqual([]);
  });
});

describe("describeRemoval", () => {
  it("anuncia o nó como assunto, sem somar as arestas na contagem", () => {
    expect(describeRemoval(1, 0)).toBe("Nó removido");
    expect(describeRemoval(2, 0)).toBe("2 nós removidos");
  });

  it("acrescenta as conexões do mesmo gesto como sufixo", () => {
    expect(describeRemoval(1, 1)).toBe("Nó removido (1 conexão removida)");
    expect(describeRemoval(1, 2)).toBe("Nó removido (2 conexões removidas)");
    expect(describeRemoval(2, 3)).toBe("2 nós removidos (3 conexões removidas)");
  });

  it("usa a conexão como assunto quando nenhum nó caiu", () => {
    expect(describeRemoval(0, 1)).toBe("Conexão removida");
    expect(describeRemoval(0, 2)).toBe("2 conexões removidas");
  });

  it("fica calado quando nada foi removido ou só houve adição", () => {
    expect(describeRemoval(0, 0)).toBeNull();
    expect(describeRemoval(-1, -1)).toBeNull();
  });

  it("anuncia só o que saiu quando adição e remoção se misturam", () => {
    // Deltas no mesmo lote: nó novo (delta de nós -1) e uma conexão que saiu
    // (delta de arestas +1) — a adição não fala, a remoção sim.
    expect(describeRemoval(-1, 1)).toBe("Conexão removida");
    // Caso inverso: nó que saiu com uma aresta nova no mesmo lote.
    expect(describeRemoval(1, -1)).toBe("Nó removido");
  });
});

describe("createInitialGraph", () => {
  it("começa vazio", () => {
    expect(createInitialGraph()).toEqual({ nodes: [], edges: [] });
  });
});

describe("catálogo", () => {
  it("tem compatibilidade declarada para todo tipo", () => {
    for (const type of FLOW_NODE_TYPES) {
      expect(CONNECTION_COMPATIBILITY[type]).toBeDefined();
      expect(FLOW_NODE_CATALOG[type].label).toBeTruthy();
    }
  });
});

describe("escopo da etapa", () => {
  // Red bridge: o editor pode falar com a API SÓ pela camada de endpoints —
  // um `fetch` solto, storage local ou cookie num componente do editor é bug.
  // O motivo é o mesmo de sempre: token e contrato ficam centralizados em
  // `lib/api`, e o grafo só é persistido via `graph-persistence` + endpoints.
  const forbidden = [
    /localStorage/,
    /sessionStorage/,
    /indexedDB/,
    /document\.cookie/,
    /\bfetch\s*\(/,
    /XMLHttpRequest/,
    /new WebSocket/,
    /sendBeacon/,
    /\baxios\b/,
  ];

  it("não usa rede/storage direto nos componentes do editor", () => {
    const editorDir = dirname(fileURLToPath(import.meta.url));
    const sources = readdirSync(editorDir).filter(
      (file) => /\.tsx?$/.test(file) && !file.endsWith(".test.ts"),
    );

    expect(sources.length).toBeGreaterThan(0);

    for (const file of sources) {
      const source = readFileSync(join(editorDir, file), "utf8");

      for (const pattern of forbidden) {
        expect(pattern.test(source), `${file} não pode usar ${pattern.source}`).toBe(false);
      }
    }
  });
});
