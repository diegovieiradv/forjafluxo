package com.flowforge.auth.exception;

/**
 * Recurso privado por ID: inexistente OU pertencente a outro usuário → mesmo
 * 404 genérico (anti-enumeração — não revela existência de ID alheio).
 *
 * <p>Política 401/403/404:
 * <ul>
 *   <li><b>401</b> — sem token / token inválido/expirado.</li>
 *   <li><b>403</b> — autenticado sem permissão quando a proibição não depende
 *       da existência do recurso.</li>
 *   <li><b>404</b> — esta exceção: recurso privado não encontrado para o usuário
 *       autenticado (mensagem sempre genérica, sem ID na resposta).</li>
 * </ul>
 *
 * Uso previsto nos endpoints de domínio (ex.: workflow no Prompt 7): a consulta
 * ownership-aware do repository retorna vazio e o endpoint lança isto.
 */
public class ResourceNotFoundException extends RuntimeException {

    /** Mensagem genérica fixa — nunca interpolar IDs ou detalhes do recurso. */
    public ResourceNotFoundException() {
        super("Resource not found");
    }
}
