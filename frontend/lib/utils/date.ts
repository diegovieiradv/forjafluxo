/**
 * Formatação de datas vindas do backend (ISO 8601) para exibição em PT-BR.
 *
 * A formatação delega ao `Date` + `toLocaleString("pt-BR")`, ou seja, usa o
 * fuso horário LOCAL do navegador. Nenhuma conversão manual para UTC é feita:
 * trocar o fuso na mão produz data/hora errada em quem não está em GMT-3.
 */

/** Texto exibido quando a data não existe ou não é interpretável. */
export const DATE_FALLBACK = "—";

const PT_BR_DATE_TIME: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

/**
 * Converte uma string ISO em `"dd/mm/aaaa, hh:mm"` (fuso local).
 * Retorna `DATE_FALLBACK` para `null`/`undefined`/string vazia/data inválida.
 */
export function formatIsoToPtBr(iso: string | null | undefined): string {
  if (!iso) return DATE_FALLBACK;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return DATE_FALLBACK;
  try {
    return date.toLocaleString("pt-BR", PT_BR_DATE_TIME);
  } catch {
    return DATE_FALLBACK;
  }
}
