import { describe, expect, it } from "vitest";
import type { WorkflowVersionGraphDataDTO } from "@/lib/api/endpoints";
import { deserializeGraph, graphSnapshot, serializeGraph } from "./graph-persistence";
import { FLOW_NODE_CATALOG, HANDLE_IN, HANDLE_OUT, type FlowEdge, type FlowNode } from "./flow-node-types";
import { getDefaultConfig } from "./flow-rules";

const TRIGGER_ID = "11111111-1111-4111-8111-111111111111";
const HTTP_ID = "22222222-2222-4222-8222-222222222222";
const EDGE_ID = "33333333-3333-4333-8333-333333333333";

/** DTO de referência cobrindo gatilho, ação, config arbitrário e handles. */
function makeDto(): WorkflowVersionGraphDataDTO {
  return {
    workflowVersionId: "v-1",
    nodes: [
      {
        id: TRIGGER_ID,
        nodeKey: TRIGGER_ID,
        nodeType: "manualTrigger",
        positionX: 80,
        positionY: 120,
        config: { type: "manualTrigger", label: "Início", description: "dispara na mão" },
      },
      {
        id: HTTP_ID,
        nodeKey: HTTP_ID,
        nodeType: "httpRequest",
        positionX: 340.5,
        positionY: 120,
        config: {
          type: "httpRequest",
          label: "Chama API",
          url: "https://example.com",
          httpMethod: "POST",
          timeoutMs: 1_000,
          headers: [{ key: "X-Test", value: "1" }],
        },
      },
    ],
    connections: [
      {
        id: EDGE_ID,
        workflowVersionId: "v-1",
        sourceNodeId: TRIGGER_ID,
        targetNodeId: HTTP_ID,
        sourceHandle: HANDLE_OUT,
        targetHandle: HANDLE_IN,
        metadata: null,
      },
    ],
  };
}

describe("deserializeGraph", () => {
  it("reconstrói nós, posições e configs do DTO", () => {
    const graph = deserializeGraph(makeDto());

    expect(graph.nodes).toHaveLength(2);

    const [trigger, http] = graph.nodes;
    expect(trigger.id).toBe(TRIGGER_ID);
    expect(trigger.type).toBe("manualTrigger");
    expect(trigger.position).toEqual({ x: 80, y: 120 });
    expect(trigger.data).toEqual({
      type: "manualTrigger",
      label: "Início",
      description: "dispara na mão",
    });

    expect(http.id).toBe(HTTP_ID);
    expect(http.type).toBe("httpRequest");
    expect(http.position).toEqual({ x: 340.5, y: 120 });
    expect(http.data).toEqual({
      type: "httpRequest",
      label: "Chama API",
      url: "https://example.com",
      httpMethod: "POST",
      timeoutMs: 1_000,
      headers: [{ key: "X-Test", value: "1" }],
    });
  });

  it("reconstrói arestas preservando ids e handles", () => {
    const graph = deserializeGraph(makeDto());

    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]).toEqual({
      id: EDGE_ID,
      source: TRIGGER_ID,
      target: HTTP_ID,
      sourceHandle: HANDLE_OUT,
      targetHandle: HANDLE_IN,
    });
  });

  it("reconstrói os defaults do catálogo quando config é null", () => {
    const dto = makeDto();
    dto.nodes[0].config = null;

    const graph = deserializeGraph(dto);

    expect(graph.nodes[0].data).toEqual(getDefaultConfig("manualTrigger"));
    expect(graph.nodes[0].data.label).toBe(FLOW_NODE_CATALOG.manualTrigger.label);
  });

  it("reconstrói os defaults quando o discriminador do config diverge do nodeType", () => {
    const dto = makeDto();
    // Config de outro tipo: `data.type` e `node.type` jamais podem divergir,
    // então o default do tipo declarado reconstrói um estado válido.
    dto.nodes[0].config = { type: "httpRequest", label: "confuso" };

    const graph = deserializeGraph(dto);

    expect(graph.nodes[0].data).toEqual(getDefaultConfig("manualTrigger"));
  });

  it("descarta nós com nodeType fora do catálogo e as arestas que os referenciam", () => {
    const dto = makeDto();
    dto.nodes.push({
      id: "44444444-4444-4444-8444-444444444444",
      nodeKey: "44444444-4444-4444-8444-444444444444",
      nodeType: "teleport",
      positionX: 0,
      positionY: 0,
      config: null,
    });
    dto.connections.push({
      id: "55555555-5555-4555-8555-555555555555",
      workflowVersionId: "v-1",
      sourceNodeId: HTTP_ID,
      targetNodeId: "44444444-4444-4444-8444-444444444444",
      sourceHandle: HANDLE_OUT,
      targetHandle: HANDLE_IN,
      metadata: null,
    });

    const graph = deserializeGraph(dto);

    expect(graph.nodes.map((node) => node.id)).toEqual([TRIGGER_ID, HTTP_ID]);
    // A aresta válida sobrevive; a que apontava para o tipo desconhecido cai.
    expect(graph.edges.map((edge) => edge.id)).toEqual([EDGE_ID]);
    // Descartes contabilizados para o workspace sinalizar (I2).
    expect(graph.discards).toEqual({ nodes: 1, edges: 1 });
  });

  it("devolve discards zerados quando nada é descartado", () => {
    const graph = deserializeGraph(makeDto());

    expect(graph.discards).toEqual({ nodes: 0, edges: 0 });
  });

  it("devolve grafo vazio para um DTO sem elementos", () => {
    const graph = deserializeGraph({ workflowVersionId: "v-1", nodes: [], connections: [] });

    expect(graph.nodes).toEqual([]);
    expect(graph.edges).toEqual([]);
    expect(graph.discards).toEqual({ nodes: 0, edges: 0 });
  });
});

describe("serializeGraph", () => {
  it("preenche nodeKey, workflowVersionId e o formato sem undefined", () => {
    const graph = deserializeGraph(makeDto());
    const dto = serializeGraph("v-2", graph.nodes, graph.edges);

    expect(dto.workflowVersionId).toBe("v-2");
    for (const node of dto.nodes) {
      expect(node.nodeKey).toBe(node.id);
    }
    const [connection] = dto.connections;
    expect(connection.workflowVersionId).toBe("v-2");
    expect(connection.metadata).toBeNull();
    expect(connection.sourceHandle).toBe(HANDLE_OUT);
    expect(connection.targetHandle).toBe(HANDLE_IN);
    // Nada de `undefined` no payload: JSON.stringify os removeria, mas o
    // contrato do backend é `null` explícito para opcional.
    expect(JSON.stringify(dto)).not.toContain("undefined");
  });

  it("normaliza handle ausente como null", () => {
    const graph = deserializeGraph(makeDto());
    const edges: FlowEdge[] = [{ ...graph.edges[0], sourceHandle: undefined, targetHandle: null }];
    const dto = serializeGraph("v-2", graph.nodes, edges);

    expect(dto.connections[0].sourceHandle).toBeNull();
    expect(dto.connections[0].targetHandle).toBeNull();
  });

  it("roundtrip serializa → desserializa preservando o conteúdo do grafo", () => {
    const original = deserializeGraph(makeDto());
    const roundtripped = deserializeGraph(serializeGraph("v-1", original.nodes, original.edges));

    expect(roundtripped.nodes).toEqual(original.nodes);
    expect(roundtripped.edges).toEqual(original.edges);
  });

  it("roundtrip é idempotente (segundo passe não altera o DTO)", () => {
    const first = deserializeGraph(makeDto());
    const once = serializeGraph("v-1", first.nodes, first.edges);
    const twiceGraph = deserializeGraph(once);
    const twice = serializeGraph("v-1", twiceGraph.nodes, twiceGraph.edges);

    expect(twice).toEqual(once);
  });
});

describe("graphSnapshot", () => {
  function snapshotOf(nodes: FlowNode[], edges: FlowEdge[]): string {
    return graphSnapshot(nodes, edges);
  }

  it("é igual para dois grafos com o mesmo conteúdo persistível", () => {
    const first = deserializeGraph(makeDto());
    const second = deserializeGraph(makeDto());

    expect(snapshotOf(first.nodes, first.edges)).toBe(snapshotOf(second.nodes, second.edges));
  });

  it("ignora flags de UI (selected e medições) — selecionar não é alteração", () => {
    const graph = deserializeGraph(makeDto());
    const touched: FlowNode[] = graph.nodes.map((node, index) => ({
      ...node,
      selected: index === 0,
      width: 200,
      height: 80,
    }));

    expect(snapshotOf(touched, graph.edges)).toBe(snapshotOf(graph.nodes, graph.edges));
  });

  it("muda quando a posição de um nó muda", () => {
    const graph = deserializeGraph(makeDto());
    const moved: FlowNode[] = graph.nodes.map((node, index) =>
      index === 0 ? { ...node, position: { x: 999, y: 999 } } : node,
    );

    expect(snapshotOf(moved, graph.edges)).not.toBe(snapshotOf(graph.nodes, graph.edges));
  });

  it("muda quando a config de um nó muda", () => {
    const graph = deserializeGraph(makeDto());
    const edited: FlowNode[] = graph.nodes.map((node, index) =>
      index === 1
        ? { ...node, data: { ...node.data, label: "Outro nome" } as typeof node.data }
        : node,
    );

    expect(snapshotOf(edited, graph.edges)).not.toBe(snapshotOf(graph.nodes, graph.edges));
  });

  it("muda quando uma aresta entra ou sai", () => {
    const graph = deserializeGraph(makeDto());

    expect(snapshotOf(graph.nodes, [])).not.toBe(snapshotOf(graph.nodes, graph.edges));
    expect(snapshotOf([], [])).not.toBe(snapshotOf(graph.nodes, graph.edges));
  });
});
