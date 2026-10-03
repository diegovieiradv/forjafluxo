import { describe, expect, it } from "vitest";
import { ApiError, isApiError, parseApiError, toFriendlyError } from "./errors";

describe("parseApiError", () => {
  it("usa o envelope do backend preservando o status HTTP real", () => {
    const error = parseApiError(400, {
      status: 400,
      error: "Bad Request",
      message: "name: must not be blank",
    });

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.error).toBe("Bad Request");
    expect(error.message).toBe("name: must not be blank");
    expect(error.name).toBe("ApiError");
  });

  it("usa o status do envelope quando o status HTTP não é confiável (0)", () => {
    const error = parseApiError(0, {
      status: 404,
      error: "Not Found",
      message: "Recurso inexistente",
    });

    expect(error.status).toBe(404);
    expect(error.message).toBe("Recurso inexistente");
  });

  it("cai no fallback PT-BR quando o body não é o envelope (HTML de proxy)", () => {
    const error = parseApiError(404, "<html><body>Not Found</body></html>");

    expect(error.status).toBe(404);
    expect(error.error).toBe("Not Found");
    expect(error.message).toBe("Recurso não encontrado.");
  });

  it("ignora envelope parcial (sem status numérico) e usa o status HTTP", () => {
    const error = parseApiError(500, { message: "boom" });

    expect(error.status).toBe(500);
    expect(error.error).toBe("Internal Server Error");
    expect(error.message).toBe(
      "O servidor encontrou um erro inesperado. Tente novamente em instantes.",
    );
  });

  it("trata falha de rede (status 0) com mensagem própria e rótulo Network Error", () => {
    const error = parseApiError(0, undefined);

    expect(error.status).toBe(0);
    expect(error.error).toBe("Network Error");
    expect(error.message).toBe(
      "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.",
    );
  });

  it("usa mensagem genérica de servidor para 5xx sem envelope", () => {
    expect(parseApiError(503, undefined).message).toBe(
      "O servidor encontrou um erro inesperado. Tente novamente em instantes.",
    );
    expect(parseApiError(503, undefined).error).toBe("Service Unavailable");
  });

  it("usa fallback por status para 401/409/429 sem envelope", () => {
    expect(parseApiError(401, undefined).message).toBe(
      "Sessão inválida ou expirada. Entre novamente.",
    );
    expect(parseApiError(409, undefined).message).toBe(
      "A operação conflita com o estado atual do recurso.",
    );
    expect(parseApiError(429, undefined).message).toBe(
      "Muitas tentativas. Aguarde um instante e tente novamente.",
    );
  });

  it("usa fallback genérico para status fora da tabela", () => {
    const error = parseApiError(418, undefined);

    expect(error.status).toBe(418);
    expect(error.error).toBe("Error");
    expect(error.message).toBe("Ocorreu um erro inesperado. Tente novamente.");
  });
});

describe("isApiError", () => {
  it("reconhece ApiError e rejeita erros genéricos", () => {
    expect(isApiError(parseApiError(404, undefined))).toBe(true);
    expect(isApiError(new Error("qualquer coisa"))).toBe(false);
    expect(isApiError(null)).toBe(false);
    expect(isApiError({ status: 404 })).toBe(false);
  });
});

describe("toFriendlyError", () => {
  it("mantém a mensagem do ApiError", () => {
    const apiError = parseApiError(409, {
      status: 409,
      error: "Conflict",
      message: "workflow com execuções",
    });

    expect(toFriendlyError(apiError)).toBe("workflow com execuções");
  });

  it("nunca expõe a mensagem crua de um erro desconhecido", () => {
    const sensitive = new Error("connect ECONNREFUSED 10.0.0.5:5432");

    expect(toFriendlyError(sensitive)).toBe(
      "Não foi possível concluir a operação. Tente novamente.",
    );
    expect(toFriendlyError("boom")).toBe(
      "Não foi possível concluir a operação. Tente novamente.",
    );
  });
});
