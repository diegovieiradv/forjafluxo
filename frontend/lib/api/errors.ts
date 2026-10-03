/**
 * Tipagem e conversão dos erros da API.
 *
 * O backend devolve sempre um envelope JSON no formato:
 *   `{ "status": 400, "error": "Bad Request", "message": "name: must not be blank; ..." }`
 * Nunca há stack trace nessa resposta — mas nada garante que um proxy/reverse
 * proxy não devolva HTML de erro, então todo body precisa de fallback seguro.
 */

/** Envelope de erro produzido pelo backend. */
export interface ApiErrorEnvelope {
  status: number;
  error: string;
  message: string;
}

/** Erro tipado de qualquer chamada da API. `status === 0` significa falha de rede. */
export class ApiError extends Error {
  /** Status HTTP (0 quando a requisição nem chegou ao servidor). */
  readonly status: number;
  /** Rótulo curto/máquina do erro (ex.: "Bad Request", "Network Error"). */
  readonly error: string;

  constructor(status: number, error: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.error = error;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<ApiErrorEnvelope>;
  return (
    typeof candidate.status === "number" &&
    typeof candidate.error === "string" &&
    typeof candidate.message === "string"
  );
}

const REASON_PHRASES: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  409: "Conflict",
  413: "Payload Too Large",
  415: "Unsupported Media Type",
  422: "Unprocessable Entity",
  429: "Too Many Requests",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
  504: "Gateway Timeout",
};

/** Mensagem amigável PT-BR usada quando o backend não devolveu o envelope. */
function fallbackMessage(status: number): string {
  if (status === 0) {
    return "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
  }
  if (status >= 500) {
    return "O servidor encontrou um erro inesperado. Tente novamente em instantes.";
  }
  switch (status) {
    case 400:
    case 422:
      return "Dados inválidos. Verifique os campos informados.";
    case 401:
      return "Sessão inválida ou expirada. Entre novamente.";
    case 403:
      return "Você não tem permissão para realizar esta ação.";
    case 404:
      return "Recurso não encontrado.";
    case 409:
      return "A operação conflita com o estado atual do recurso.";
    case 413:
      return "O conteúdo enviado é grande demais.";
    case 415:
      return "Formato de conteúdo não suportado.";
    case 429:
      return "Muitas tentativas. Aguarde um instante e tente novamente.";
    default:
      return "Ocorreu um erro inesperado. Tente novamente.";
  }
}

function reasonPhrase(status: number): string {
  if (status === 0) return "Network Error";
  return REASON_PHRASES[status] ?? (status >= 500 ? "Internal Server Error" : "Error");
}

/**
 * Converte `(status HTTP, body)` em `ApiError`.
 *
 * O status HTTP é a fonte de verdade; o envelope só contribui com `error` e
 * `message`. Qualquer body que não seja o envelope (HTML, texto vazio, JSON
 * fora do formato) cai em um fallback amigável — sem stack trace, sem vazamento.
 */
export function parseApiError(status: number, body: unknown): ApiError {
  if (isApiErrorEnvelope(body)) {
    const resolvedStatus = status > 0 ? status : body.status;
    return new ApiError(resolvedStatus, body.error, body.message);
  }
  return new ApiError(status, reasonPhrase(status), fallbackMessage(status));
}

/**
 * Mensagem segura para exibir ao usuário.
 * Mantém a mensagem do backend quando temos um `ApiError`; caso contrário usa
 * um texto genérico (nunca `Error.message` cru, que pode conter detalhes internos).
 */
export function toFriendlyError(error: unknown): string {
  if (isApiError(error)) return error.message;
  return "Não foi possível concluir a operação. Tente novamente.";
}
