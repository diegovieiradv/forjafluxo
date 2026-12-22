import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import React from "react";
import { WorkflowValidationSection } from "./workflow-validation-section";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { ValidationResult } from "@/lib/api/endpoints";
import type { FlowNode, FlowEdge } from "./flow-node-types";
import { computeNodeValidationCounts, type DeserializedGraph } from "./graph-persistence";
import { useWorkflowValidation } from "./use-workflow-validation";
import { selectOnlyNode } from "./node-navigation";
import { EditorWorkspace } from "./editor-workspace";

// Import the actual component for testing
import { NodeValidationBadge } from "./node-validation-badge";

// Mock dos endpoints - apenas validateWorkflow e saveGraph
vi.mock("@/lib/api/endpoints", () => ({
  validateWorkflow: vi.fn(),
  saveGraph: vi.fn(),
}));

// Import mock functions after vi.mock declaration
import { validateWorkflow, saveGraph } from "@/lib/api/endpoints";

/**
 * Testes da validação de workflow — Prompt 15 / Modelo D Híbrido.
 */
describe("Validação de workflow — Modelo D (híbrido)", () => {
  const mockVersionId = "version-456";

  const defaultProps = {
    status: "idle" as const,
    result: null as ValidationResult | null,
    networkError: null as string | null,
    onValidate: vi.fn(),
    onNavigateToNode: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  /* ----------------------------------------------------------- a. Botão de validação da seção */
  describe("Botão de validação da seção", () => {
    it("chama onValidate quando o botão Validar é clicado", async () => {
      const onValidate = vi.fn();

      render(<WorkflowValidationSection {...defaultProps} onValidate={onValidate} />);

      const validateButton = screen.getByRole("button", { name: /validar/i });
      fireEvent.click(validateButton);

      expect(onValidate).toHaveBeenCalledTimes(1);
    });

    it("desabilita o botão durante validação", async () => {
      const onValidate = vi.fn().mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<WorkflowValidationSection {...defaultProps} onValidate={onValidate} status="validating" />);

      const validateButton = screen.getByRole("button", { name: /validando/i });
      expect(validateButton).toBeDisabled();
    });
  });

  /* ----------------------------------------------------------- b. saveGraph NÃO é chamado pela seção */
  describe("saveGraph não é chamado ao acionar a validação", () => {
    it("não chama saveGraph durante a validação", async () => {
      // Este teste verifica que o componente não salva automaticamente
      // O save é feito separadamente pelo EditorWorkspace
      const onValidate = vi.fn();

      render(<WorkflowValidationSection {...defaultProps} onValidate={onValidate} />);

      const validateButton = screen.getByRole("button", { name: /validar/i });
      fireEvent.click(validateButton);

      // O componente apenas chama onValidate, não saveGraph internamente
      expect(onValidate).toHaveBeenCalled();
      expect(saveGraph).not.toHaveBeenCalled();
    });
  });

  /* ----------------------------------------------------------- c. Erros e avisos renderizados separadamente */
  describe("Erros e avisos renderizados separadamente", () => {
    it("mostra contagem de erros", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [
          { code: "E001", message: "Erro 1", nodeId: null, edgeId: null, severity: "ERROR" },
          { code: "E002", message: "Erro 2", nodeId: null, edgeId: null, severity: "ERROR" },
          { code: "E003", message: "Erro 3", nodeId: null, edgeId: null, severity: "ERROR" },
        ],
        warnings: [],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(<WorkflowValidationSection {...defaultProps} status="results" result={result} />);

      expect(screen.getByText("Erro (3)")).toBeInTheDocument();
    });

    it("mostra mensagens de erro individualmente", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [{ code: "E001", message: "Mensagem de erro de teste", nodeId: null, edgeId: null, severity: "ERROR" }],
        warnings: [],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(<WorkflowValidationSection {...defaultProps} status="results" result={result} />);

      expect(screen.getByText("Mensagem de erro de teste")).toBeInTheDocument();
      expect(screen.getByText("E001")).toBeInTheDocument();
    });

    it("mostra contagem de avisos", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [],
        warnings: [{ code: "W001", message: "Aviso 1", nodeId: null, edgeId: null, severity: "WARNING" }],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(<WorkflowValidationSection {...defaultProps} status="results" result={result} />);

      expect(screen.getByText("Aviso (1)")).toBeInTheDocument();
    });

    it("mostra mensagens de aviso individualmente", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [],
        warnings: [{ code: "W001", message: "Mensagem de aviso de teste", nodeId: null, edgeId: null, severity: "WARNING" }],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(<WorkflowValidationSection {...defaultProps} status="results" result={result} />);

      expect(screen.getByText("Mensagem de aviso de teste")).toBeInTheDocument();
      expect(screen.getByText("W001")).toBeInTheDocument();
    });
  });

  /* ----------------------------------------------------------- d. Contagens por nó na LISTA da seção — os badges nos
       próprios nós são cobertos pelo teste de integração com EditorWorkspace no fim do arquivo */
  describe("Lista da seção destaca issues vinculadas a nodeId", () => {
    it("mostra contagem de erros na lista quando há issues vinculados a nodeId", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [{ code: "E001", message: "Erro no nó 1", nodeId: "node-1", edgeId: null, severity: "ERROR" }],
        warnings: [],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(<WorkflowValidationSection {...defaultProps} status="results" result={result} />);

      // O badge deve estar visível na lista de erros
      expect(screen.getByText("Erro (1)")).toBeInTheDocument();
    });

    it("mostra contagem de avisos quando há avisos vinculados a nodeId", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [],
        warnings: [{ code: "W001", message: "Aviso no nó 1", nodeId: "node-1", edgeId: null, severity: "WARNING" }],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(<WorkflowValidationSection {...defaultProps} status="results" result={result} />);

      expect(screen.getByText("Aviso (1)")).toBeInTheDocument();
    });
  });

  /* ----------------------------------------------------------- e. "Ver nó" chama handler de navegação */
  describe('"Ver nó" chama o handler de seleção e centralização', () => {
    it("chama onNavigateToNode com o nodeId correto", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [
          { code: "E001", message: "Erro no nó", nodeId: "node-1", edgeId: null, severity: "ERROR" },
        ],
        warnings: [],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      const onNavigateToNode = vi.fn();

      render(
        <WorkflowValidationSection
          {...defaultProps}
          status="results"
          result={result}
          onNavigateToNode={onNavigateToNode}
        />
      );

      const verNoButton = screen.getByRole("button", { name: /ver nó/i });
      fireEvent.click(verNoButton);

      expect(onNavigateToNode).toHaveBeenCalledTimes(1);
      expect(onNavigateToNode).toHaveBeenCalledWith("node-1");
    });

    it("não mostra botão 'Ver nó' quando issue não tem nodeId", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [
          { code: "E001", message: "Erro sem nodeId", nodeId: null, edgeId: null, severity: "ERROR" },
        ],
        warnings: [],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(
        <WorkflowValidationSection
          {...defaultProps}
          status="results"
          result={result}
        />
      );

      const verNoButtons = screen.queryAllByRole("button", { name: /ver nó/i });
      expect(verNoButtons).toHaveLength(0);
    });

    it("não mostra botão 'Ver nó' quando nodeId é null", async () => {
      const result: ValidationResult = {
        valid: false,
        errors: [
          { code: "E001", message: "Erro sem nodeId", nodeId: null, edgeId: null, severity: "ERROR" },
        ],
        warnings: [],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      const onNavigateToNode = vi.fn();

      render(
        <WorkflowValidationSection
          {...defaultProps}
          status="results"
          result={result}
          onNavigateToNode={onNavigateToNode}
        />
      );

      // O botão "Ver nó" não deve existir quando nodeId é null
      const verNoButtons = screen.queryAllByRole("button", { name: /ver nó/i });
      expect(verNoButtons).toHaveLength(0);
    });
  });

  /* ----------------------------------------------------------- f. Estado success sem erros */
  describe("Estado success sem erros", () => {
    it("mostra mensagem de sucesso quando validação passa", async () => {
      const result: ValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
        versionId: mockVersionId,
        validatedAt: "2024-01-01T00:00:00Z",
      };

      render(
        <WorkflowValidationSection
          {...defaultProps}
          status="success"
          result={result}
        />
      );

      expect(screen.getByText("Validação concluída sem erros.")).toBeInTheDocument();
    });
  });
});

/*
 * Testes separados para a função computeNodeValidationCounts
 * Essenciais para validar a lógica de contagem dos badges
 */
describe("computeNodeValidationCounts", () => {
  const mockVersionId = "version-456";

  it("conta erros por nodeId", async () => {
    const result: ValidationResult = {
      valid: false,
      errors: [
        { code: "E001", message: "Erro 1", nodeId: "node-1", edgeId: null, severity: "ERROR" },
        { code: "E002", message: "Erro 2", nodeId: "node-1", edgeId: null, severity: "ERROR" },
        { code: "E003", message: "Erro 3", nodeId: "node-2", edgeId: null, severity: "ERROR" },
      ],
      warnings: [],
      versionId: mockVersionId,
      validatedAt: "2024-01-01T00:00:00Z",
    };

    const counts = computeNodeValidationCounts(result);

    expect(counts.get("node-1")).toEqual({ errors: 2, warnings: 0 });
    expect(counts.get("node-2")).toEqual({ errors: 1, warnings: 0 });
  });

  it("conta avisos por nodeId", async () => {
    const result: ValidationResult = {
      valid: false,
      errors: [],
      warnings: [
        { code: "W001", message: "Aviso 1", nodeId: "node-1", edgeId: null, severity: "WARNING" },
      ],
      versionId: mockVersionId,
      validatedAt: "2024-01-01T00:00:00Z",
    };

    const counts = computeNodeValidationCounts(result);

    expect(counts.get("node-1")).toEqual({ errors: 0, warnings: 1 });
  });

  it("conta erros e avisos misturados por nodeId", async () => {
    const result: ValidationResult = {
      valid: false,
      errors: [
        { code: "E001", message: "Erro 1", nodeId: "node-1", edgeId: null, severity: "ERROR" },
        { code: "E002", message: "Erro 2", nodeId: "node-1", edgeId: null, severity: "ERROR" },
      ],
      warnings: [
        { code: "W001", message: "Aviso 1", nodeId: "node-1", edgeId: null, severity: "WARNING" },
        { code: "W002", message: "Aviso 2", nodeId: "node-2", edgeId: null, severity: "WARNING" },
      ],
      versionId: mockVersionId,
      validatedAt: "2024-01-01T00:00:00Z",
    };

    const counts = computeNodeValidationCounts(result);

    expect(counts.get("node-1")).toEqual({ errors: 2, warnings: 1 });
    expect(counts.get("node-2")).toEqual({ errors: 0, warnings: 1 });
  });

  it("ignora issues sem nodeId (problemas gerais do workflow)", async () => {
    const result: ValidationResult = {
      valid: false,
      errors: [
        { code: "E001", message: "Erro geral", nodeId: null, edgeId: null, severity: "ERROR" },
      ],
      warnings: [
        { code: "W001", message: "Aviso geral", nodeId: null, edgeId: null, severity: "WARNING" },
      ],
      versionId: mockVersionId,
      validatedAt: "2024-01-01T00:00:00Z",
    };

    const counts = computeNodeValidationCounts(result);

    expect(counts.size).toBe(0);
  });

  it("retorna Map vazio para null", async () => {
    const counts = computeNodeValidationCounts(null);

    expect(counts.size).toBe(0);
  });
});

/* ----------------------------------------------------------- Testes do hook useWorkflowValidation */
describe("useWorkflowValidation hook", () => {
  const mockNodes: FlowNode[] = [
    {
      id: "node-1",
      type: "manualTrigger",
      position: { x: 0, y: 0 },
      data: { type: "manualTrigger", label: "Trigger" },
    },
    {
      id: "node-2",
      type: "httpRequest",
      position: { x: 200, y: 0 },
      data: {
        type: "httpRequest",
        label: "Request",
        url: "https://example.com",
        httpMethod: "GET",
        timeoutMs: 30000,
        headers: [],
      },
    },
  ];

  const mockEdges: FlowEdge[] = [
    {
      id: "edge-1",
      source: "node-1",
      target: "node-2",
      sourceHandle: "out",
      targetHandle: "in",
    },
  ];

  const workflowId = "workflow-123";
  const versionId = "version-456";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("1. validateWorkflow é chamado com o DTO serializado do grafo atual", () => {
    it("chama validateWorkflow com o DTO serializado correto", async () => {
      vi.mocked(validateWorkflow).mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
        versionId,
        validatedAt: "2024-01-01T00:00:00Z",
      });

      const { result } = renderHook(() =>
        useWorkflowValidation({
          workflowId,
          versionId,
          nodes: mockNodes,
          edges: mockEdges,
        })
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      expect(validateWorkflow).toHaveBeenCalledWith(
        workflowId,
        versionId,
        expect.objectContaining({
          workflowVersionId: versionId,
          nodes: expect.arrayContaining([
            expect.objectContaining({ id: "node-1", nodeType: "manualTrigger" }),
          ]),
          connections: [
            expect.objectContaining({
              sourceNodeId: "node-1",
              targetNodeId: "node-2",
            }),
          ],
        })
      );
    });
  });

  describe("2. saveGraph NÃO é chamado durante/pós validação", () => {
    it("não chama saveGraph durante a validação", async () => {
      vi.mocked(validateWorkflow).mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
        versionId,
        validatedAt: "2024-01-01T00:00:00Z",
      });

      const { result } = renderHook(() =>
        useWorkflowValidation({
          workflowId,
          versionId,
          nodes: mockNodes,
          edges: mockEdges,
        })
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      // O hook só chama validateWorkflow, não saveGraph internamente
      expect(vi.mocked(validateWorkflow)).toHaveBeenCalled();
      expect(vi.mocked(saveGraph)).not.toHaveBeenCalled();
    });

    it("não chama saveGraph após sucesso na validação", async () => {
      vi.mocked(validateWorkflow).mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
        versionId,
        validatedAt: "2024-01-01T00:00:00Z",
      });

      const { result } = renderHook(() =>
        useWorkflowValidation({
          workflowId,
          versionId,
          nodes: mockNodes,
          edges: mockEdges,
        })
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      // Estado deve ser sucesso, mas saveGraph não foi chamado
      expect(result.current.validationState.status).toBe("success");
      expect(vi.mocked(saveGraph)).not.toHaveBeenCalled();
    });
  });

  describe("3. Sucesso com errors/warnings", () => {
    it("status === results e result preservado", async () => {
      vi.mocked(validateWorkflow).mockResolvedValue({
        valid: false,
        errors: [{ code: "E001", message: "Erro teste", nodeId: null, edgeId: null, severity: "ERROR" }],
        warnings: [],
        versionId,
        validatedAt: "2024-01-01T00:00:00Z",
      });

      const { result } = renderHook(() =>
        useWorkflowValidation({
          workflowId,
          versionId,
          nodes: mockNodes,
          edges: mockEdges,
        })
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      expect(result.current.validationState.status).toBe("results");
      expect(result.current.validationState.result).not.toBeNull();
      expect(result.current.validationState.result?.errors).toHaveLength(1);
      expect(result.current.validationState.networkError).toBeNull();
    });
  });

  describe("4. Sucesso sem issues", () => {
    it("status === success", async () => {
      vi.mocked(validateWorkflow).mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
        versionId,
        validatedAt: "2024-01-01T00:00:00Z",
      });

      const { result } = renderHook(() =>
        useWorkflowValidation({
          workflowId,
          versionId,
          nodes: mockNodes,
          edges: mockEdges,
        })
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      expect(result.current.validationState.status).toBe("success");
      expect(result.current.validationState.result).not.toBeNull();
      expect(result.current.validationState.result?.valid).toBe(true);
    });
  });

  describe("5. Falha de rede", () => {
    it("status === error e networkError truthy", async () => {
      vi.mocked(validateWorkflow).mockRejectedValue(new Error("boom"));

      const { result } = renderHook(() =>
        useWorkflowValidation({
          workflowId,
          versionId,
          nodes: mockNodes,
          edges: mockEdges,
        })
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      expect(result.current.validationState.status).toBe("error");
      expect(result.current.validationState.networkError).toBe("boom");
      expect(result.current.validationState.result).toBeNull();
    });
  });

  describe("6. Resposta obsoleta", () => {
    it("a segunda resposta (resolvida antes) prevalece sobre a primeira", async () => {
      // Criar promessas controladas manualmente
      let resolveFirst!: (value: ValidationResult) => void;
      let resolveSecond!: (value: ValidationResult) => void;

      const firstPromise = new Promise<ValidationResult>((resolve) => {
        resolveFirst = resolve;
      });

      const secondPromise = new Promise<ValidationResult>((resolve) => {
        resolveSecond = resolve;
      });

      // Mock com fila de implementações
      vi.mocked(validateWorkflow)
        .mockImplementationOnce(() => firstPromise)
        .mockImplementationOnce(() => secondPromise);

      const { result, rerender } = renderHook(
        ({ nodes, edges }: { nodes: FlowNode[]; edges: FlowEdge[] }) =>
          useWorkflowValidation({
            workflowId,
            versionId,
            nodes,
            edges,
          }),
        { initialProps: { nodes: mockNodes, edges: mockEdges } }
      );

      // Primeira chamada de handleValidate
      await act(async () => {
        result.current.handleValidate();
      });

      // Rerender com nós diferentes: invalida a primeira requisição em voo
      // (efeito de invalidação) e atualiza o closure do hook
      const modifiedNodes = [
        ...mockNodes,
        {
          id: "node-3",
          type: "manualTrigger",
          position: { x: 400, y: 0 },
          data: { type: "manualTrigger", label: "Trigger 2" } as FlowNode["data"],
        },
      ] as FlowNode[];

      await act(async () => {
        rerender({ nodes: modifiedNodes, edges: mockEdges });
      });

      // Segunda chamada DEPOIS do rerender: usa o closure novo (grafo já
      // modificado) — uma chamada no mesmo act usaria o closure antigo e a
      // requisição sairia com o grafo antigo (descartada por design)
      await act(async () => {
        result.current.handleValidate();
      });

      // Resolver primeira promessa (estática, "stale")
      await act(async () => {
        resolveFirst({
          valid: true,
          errors: [],
          warnings: [],
          versionId,
          validatedAt: "2024-01-01T00:00:00Z",
        });
      });

      // A resposta estática (1ª requisição, já invalidada) NÃO altera o estado:
      // a 2ª requisição continua em voo
      expect(result.current.validationState.status).toBe("validating");

      // Resolver segunda promessa (a mais recente)
      await act(async () => {
        resolveSecond({
          valid: false,
          errors: [{ code: "E001", message: "Erro da segunda chamada", nodeId: null, edgeId: null, severity: "ERROR" }],
          warnings: [],
          versionId,
          validatedAt: "2024-01-01T00:00:00Z",
        });
      });

      // Estado final deve refletir a SEGUNDA resposta
      expect(result.current.validationState.status).toBe("results");
      expect(result.current.validationState.result?.errors).toHaveLength(1);
      expect(result.current.validationState.result?.errors[0].message).toBe("Erro da segunda chamada");
    });
  });

  describe("7. Invalidação real", () => {
    it("volta para idle quando o grafo muda após a validação", async () => {
      vi.mocked(validateWorkflow).mockResolvedValue({
        valid: false,
        errors: [{ code: "E001", message: "Erro teste", nodeId: null, edgeId: null, severity: "ERROR" }],
        warnings: [],
        versionId,
        validatedAt: "2024-01-01T00:00:00Z",
      });

      const { result, rerender } = renderHook(
        ({ nodes, edges }: { nodes: FlowNode[]; edges: FlowEdge[] }) =>
          useWorkflowValidation({
            workflowId,
            versionId,
            nodes,
            edges,
          }),
        { initialProps: { nodes: mockNodes, edges: mockEdges } }
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      // Após validação, o status deve ser "results"
      expect(result.current.validationState.status).toBe("results");

      // Simular mudança real no grafo - modificar a posição de um nó
      const modifiedNodes: FlowNode[] = [
        {
          id: "node-1",
          type: "manualTrigger",
          position: { x: 0, y: 0 },
          data: { type: "manualTrigger", label: "Trigger" },
        },
        {
          id: "node-2",
          type: "httpRequest",
          position: { x: 999, y: 0 }, // Posição modificada - mudança real no grafo
          data: {
            type: "httpRequest",
            label: "Request",
            url: "https://example.com",
            httpMethod: "GET",
            timeoutMs: 30000,
            headers: [],
          },
        },
      ];

      await act(async () => {
        rerender({ nodes: modifiedNodes, edges: mockEdges });
      });

      // Estado deve ter volatado para idle pois snapshot mudou
      expect(result.current.validationState.status).toBe("idle");
      expect(result.current.validationState.result).toBeNull();
    });

    it("NÃO invalida quando só a seleção muda", async () => {
      vi.mocked(validateWorkflow).mockResolvedValue({
        valid: false,
        errors: [{ code: "E001", message: "Erro teste", nodeId: null, edgeId: null, severity: "ERROR" }],
        warnings: [],
        versionId,
        validatedAt: "2024-01-01T00:00:00Z",
      });

      const { result, rerender } = renderHook(
        ({ nodes, edges }: { nodes: FlowNode[]; edges: FlowEdge[] }) =>
          useWorkflowValidation({
            workflowId,
            versionId,
            nodes,
            edges,
          }),
        { initialProps: { nodes: mockNodes, edges: mockEdges } }
      );

      await act(async () => {
        await result.current.handleValidate();
      });

      // Após validação, o status deve ser "results"
      expect(result.current.validationState.status).toBe("results");

      // Rerender com selection modificado (mesmo position, shape, data)
      const nodesWithSelection: FlowNode[] = [
        {
          id: "node-1",
          type: "manualTrigger",
          position: { x: 0, y: 0 },
          data: { type: "manualTrigger", label: "Trigger" },
          selected: true, // selection mudou
        },
        {
          id: "node-2",
          type: "httpRequest",
          position: { x: 200, y: 0 },
          data: {
            type: "httpRequest",
            label: "Request",
            url: "https://example.com",
            httpMethod: "GET",
            timeoutMs: 30000,
            headers: [],
          },
        },
      ];

      await act(async () => {
        rerender({ nodes: nodesWithSelection, edges: mockEdges });
      });

      // O snapshot REAL não inclui "selected", então NÃO deve invalidar
      expect(result.current.validationState.status).toBe("results");
    });

    it("mantém idle quando a resposta antiga resolve depois de o grafo mudar com requisição em voo", async () => {
      // Promessa controlada: a primeira validação fica pendente
      let resolveFirst!: (value: ValidationResult) => void;
      vi.mocked(validateWorkflow).mockImplementationOnce(
        () =>
          new Promise<ValidationResult>((resolve) => {
            resolveFirst = resolve;
          }),
      );

      const { result, rerender } = renderHook(
        ({ nodes, edges }: { nodes: FlowNode[]; edges: FlowEdge[] }) =>
          useWorkflowValidation({
            workflowId,
            versionId,
            nodes,
            edges,
          }),
        { initialProps: { nodes: mockNodes, edges: mockEdges } }
      );

      // Dispara a validação sem resolver a promessa (requisição em voo)
      await act(async () => {
        result.current.handleValidate();
      });
      expect(result.current.validationState.status).toBe("validating");

      // Muda o grafo com a requisição pendente: o efeito de invalidação
      // reseta para idle E incrementa o requestId (mata a requisição em voo)
      const modifiedNodes: FlowNode[] = [
        { ...mockNodes[0] },
        { ...mockNodes[1], position: { x: 999, y: 0 } },
      ];
      await act(async () => {
        rerender({ nodes: modifiedNodes, edges: mockEdges });
      });
      expect(result.current.validationState.status).toBe("idle");

      // Resolve a promessa antiga: o resultado obsoleto NÃO pode ser aplicado
      await act(async () => {
        resolveFirst({
          valid: true,
          errors: [],
          warnings: [],
          versionId,
          validatedAt: "2024-01-01T00:00:00Z",
        });
      });

      expect(result.current.validationState.status).toBe("idle");
      expect(result.current.validationState.result).toBeNull();
    });
  });
});

/* ----------------------------------------------------------- Testes da função selectOnlyNode */
describe("selectOnlyNode", () => {
  const nodes: FlowNode[] = [
    { id: "node-1", type: "manualTrigger", position: { x: 0, y: 0 }, data: { type: "manualTrigger", label: "A" } },
    { id: "node-2", type: "httpRequest", position: { x: 100, y: 0 }, data: { type: "httpRequest", label: "B", url: "https://x.com", httpMethod: "GET", timeoutMs: 30000, headers: [] }, selected: true },
    { id: "node-3", type: "condition", position: { x: 200, y: 0 }, data: { type: "condition", label: "C", field: "x", operator: "equals", value: "1" }, selected: true },
  ];

  describe("a) seleciona só o alvo e desmarca os demais", () => {
    it("seleciona apenas o node alvo", () => {
      const result = selectOnlyNode(nodes, "node-2");

      expect(result).not.toBeNull();
      expect(result![0].selected).toBe(false);
      expect(result![1].selected).toBe(true); // alvo
      expect(result![2].selected).toBe(false);
    });

    it("desmarca o node já selecionado quando aponta para outro", () => {
      const result = selectOnlyNode(nodes, "node-3");

      expect(result).not.toBeNull();
      expect(result![0].selected).toBe(false);
      expect(result![1].selected).toBe(false); // foi desmarcado
      expect(result![2].selected).toBe(true);  // novo alvo
    });
  });

  describe("b) retorna null para id inexistente", () => {
    it("retorna null quando o nodeId não existe", () => {
      const result = selectOnlyNode(nodes, "nonexistent-id");

      expect(result).toBeNull();
    });
  });

  describe("c) não muta o array original", () => {
    it("não modifica o array original", () => {
      // Deep copy: uma cópia rasa ([...nodes]) compartilharia os MESMOS
      // objetos e a comparação seria vacuamente verdadeira mesmo com mutação
      // in place dos nós.
      const originalNodes = structuredClone(nodes);
      const result = selectOnlyNode(nodes, "node-1");

      expect(nodes).toEqual(originalNodes); // array original inalterado
      expect(result).not.toBe(null);
      expect(result).not.toBe(nodes); // novo array
    });

    it("não modifica os objetos nós originais", () => {
      const originalNode2 = { ...nodes[1] };
      selectOnlyNode(nodes, "node-1");

      expect(nodes[1].selected).toEqual(originalNode2.selected); // inalterado
    });
  });
});

/* ----------------------------------------------------------- Testes do NodeValidationBadge via HttpRequestNode */
describe("NodeValidationBadge via HttpRequestNode", () => {
  it("mostra badge com o texto '2' quando há 2 erros", () => {
    // HttpRequestNode usa NodeValidationBadge internamente
    // Precisamos testar diretamente o NodeValidationBadge
    // pois NodeProps do React Flow requer contexto do React Flow
    const { container } = render(
      <NodeValidationBadge errors={2} warnings={0} />
    );

    // Badge deve estar visível com o número 2
    expect(screen.queryByTitle(/2 erro/i)).not.toBeNull();
    expect(container.textContent).toContain("2");
  });

  it("não mostra badge quando errors e warnings são 0 ou ausentes", () => {
    const { container } = render(
      <NodeValidationBadge errors={0} warnings={0} />
    );

    // Badge deve retornar null
    expect(container.firstChild).toBeNull();
  });

  it("mostra badge com warnings quando não há erros", () => {
    render(
      <NodeValidationBadge errors={0} warnings={1} />
    );

    expect(screen.queryByTitle(/1 aviso/i)).not.toBeNull();
  });
});

/* ----------------------------------------------------------- Integração: badge nos nós reais (EditorWorkspace) */
describe("Badges de validação nos nós (integração EditorWorkspace)", () => {
  const workflowId = "workflow-123";
  const versionId = "version-456";

  const initialGraph: DeserializedGraph = {
    nodes: [
      {
        id: "node-1",
        type: "manualTrigger",
        position: { x: 0, y: 0 },
        data: { type: "manualTrigger", label: "Trigger" },
      },
      {
        id: "node-2",
        type: "httpRequest",
        position: { x: 200, y: 0 },
        data: {
          type: "httpRequest",
          label: "Request",
          url: "https://example.com",
          httpMethod: "GET",
          timeoutMs: 30000,
          headers: [],
        },
      },
    ],
    edges: [],
    discards: { nodes: 0, edges: 0 },
  };

  function renderWorkspace() {
    return render(
      <EditorWorkspace
        libraryOpen={false}
        onCloseLibrary={() => {}}
        propertiesOpen={false}
        onCloseProperties={() => {}}
        workflowId={workflowId}
        versionId={versionId}
        initialGraph={initialGraph}
        onPersistenceChange={() => {}}
        saveRequestRef={{ current: null }}
      />
    );
  }

  it("renderiza os nós, mostra o badge de erro após a validação e limpa o contador na validação seguinte sem issues", async () => {
    vi.mocked(validateWorkflow).mockResolvedValue({
      valid: false,
      errors: [
        { code: "E001", message: "Erro no nó 1", nodeId: "node-1", edgeId: null, severity: "ERROR" },
      ],
      warnings: [],
      versionId,
      validatedAt: "2024-01-01T00:00:00Z",
    });

    renderWorkspace();

    // Os nós reais do canvas estão renderizados (o bloco da seção não renderiza nós)
    expect(await screen.findByText("Trigger")).toBeInTheDocument();
    // Sem validação ainda: nenhum badge
    expect(screen.queryByTitle("1 erro")).not.toBeInTheDocument();

    const validateButton = screen.getByRole("button", { name: /validar/i });
    await act(async () => {
      fireEvent.click(validateButton);
    });

    // Badge de contagem aparece NO Nó após a validação (N-4.1)
    expect(await screen.findByTitle("1 erro")).toBeInTheDocument();

    // Nova validação sem issues: o contador antigo é removido (N-2) —
    // sem a correção o badge "1 erro" persistiria do resultado anterior
    vi.mocked(validateWorkflow).mockResolvedValue({
      valid: true,
      errors: [],
      warnings: [],
      versionId,
      validatedAt: "2024-01-01T00:00:01Z",
    });

    await act(async () => {
      fireEvent.click(validateButton);
    });

    await waitFor(() => {
      expect(screen.queryByTitle("1 erro")).not.toBeInTheDocument();
    });
    // A seção continua viva mostrando o novo resultado (sucesso)
    expect(screen.getByText("Validação concluída sem erros.")).toBeInTheDocument();
  });
});