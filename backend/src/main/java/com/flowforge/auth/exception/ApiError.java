package com.flowforge.auth.exception;

/**
 * Corpo JSON único de erro da API: {status, error, message}.
 * Sem stacktrace e sem detalhes internos.
 */
public record ApiError(int status, String error, String message) {
}
