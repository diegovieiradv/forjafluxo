import { describe, expect, it } from "vitest";
import { DATE_FALLBACK, formatIsoToPtBr } from "./date";

describe("formatIsoToPtBr", () => {
  it("formata data/hora no padrão brasileiro", () => {
    // ISO sem offset é interpretada no fuso local: o teste não depende de TZ.
    expect(formatIsoToPtBr("2026-03-15T14:30:00")).toBe("15/03/2026, 14:30");
  });

  it("zera minutos com dígitos duplos", () => {
    expect(formatIsoToPtBr("2025-12-01T09:05:00")).toBe("01/12/2025, 09:05");
  });

  it("devolve o fallback para valores vazios", () => {
    expect(formatIsoToPtBr(null)).toBe(DATE_FALLBACK);
    expect(formatIsoToPtBr(undefined)).toBe(DATE_FALLBACK);
    expect(formatIsoToPtBr("")).toBe(DATE_FALLBACK);
  });

  it("devolve o fallback para datas inválidas", () => {
    expect(formatIsoToPtBr("não é data")).toBe(DATE_FALLBACK);
    expect(formatIsoToPtBr("2026-13-45T99:99:99")).toBe(DATE_FALLBACK);
  });

  it("formata ISO com offset mantendo o instante local", () => {
    // 14:30Z vira o horário local equivalente; só o formato é fixo.
    const formatted = formatIsoToPtBr("2026-03-15T14:30:00.000Z");

    expect(formatted).toMatch(/^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}$/);
  });
});
