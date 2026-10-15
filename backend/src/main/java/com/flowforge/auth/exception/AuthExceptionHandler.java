package com.flowforge.auth.exception;

import java.util.stream.Collectors;

import com.flowforge.workflow.InvalidGraphDataException;
import com.flowforge.workflow.WorkflowHasExecutionsException;
import com.flowforge.workflow.WorkflowVersionAlreadyPublishedException;
import com.flowforge.workflow.WorkflowVersionConflictException;
import com.flowforge.workflow.WorkflowVersionNotEditableException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Erros da API em JSON consistente: {status, error, message}.
 * 500 nunca carrega stacktrace no corpo — o detalhe vai só para o log do servidor.
 */
@RestControllerAdvice
public class AuthExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(AuthExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .collect(Collectors.joining("; "));
        if (message.isEmpty()) {
            message = "Validation failed";
        }
        return error(HttpStatus.BAD_REQUEST, message);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> handleUnreadableBody(HttpMessageNotReadableException ex) {
        return error(HttpStatus.BAD_REQUEST, "Malformed request body");
    }

    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<ApiError> handleDuplicateEmail(DuplicateEmailException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** 409: workflow com histórico de execuções não pode ser apagado — mensagem genérica, sem SQL/detalhes. */
    @ExceptionHandler(WorkflowHasExecutionsException.class)
    public ResponseEntity<ApiError> handleWorkflowHasExecutions(WorkflowHasExecutionsException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** 409: publicar de novo uma versão já ACTIVE — mensagem genérica fixa, sem ids/status internos. */
    @ExceptionHandler(WorkflowVersionAlreadyPublishedException.class)
    public ResponseEntity<ApiError> handleWorkflowVersionAlreadyPublished(
            WorkflowVersionAlreadyPublishedException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** 409: UNIQUE (workflow_id, version_number) violada — fallback de numeração, sem SQL/detalhes. */
    @ExceptionHandler(WorkflowVersionConflictException.class)
    public ResponseEntity<ApiError> handleWorkflowVersionConflict(WorkflowVersionConflictException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** 409: save do grafo em versão que saiu de DRAFT — conflito de estado, mensagem genérica fixa. */
    @ExceptionHandler(WorkflowVersionNotEditableException.class)
    public ResponseEntity<ApiError> handleWorkflowVersionNotEditable(WorkflowVersionNotEditableException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** 400: payload de grafo rejeitado pela validação (mismatch de versão, dados inconsistentes). */
    @ExceptionHandler(InvalidGraphDataException.class)
    public ResponseEntity<ApiError> handleInvalidGraphData(InvalidGraphDataException ex) {
        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<ApiError> handleInvalidCredentials(InvalidCredentialsException ex) {
        return error(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    @ExceptionHandler(InvalidTokenException.class)
    public ResponseEntity<ApiError> handleInvalidToken(InvalidTokenException ex) {
        return error(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    /** 404 anti-enumeração: recurso privado inexistente OU de outro usuário → mesma resposta. */
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiError> handleResourceNotFound(ResourceNotFoundException ex) {
        return error(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleUnexpected(Exception ex) {
        // Erros próprios do Spring MVC (404/405/...) mantêm o status original.
        if (ex instanceof ErrorResponse errorResponse) {
            HttpStatus status = HttpStatus.resolve(errorResponse.getStatusCode().value());
            if (status != null) {
                return error(status, status.getReasonPhrase());
            }
        }
        log.error("Erro inesperado tratado pelo AuthExceptionHandler", ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error");
    }

    private static ResponseEntity<ApiError> error(HttpStatus status, String message) {
        return ResponseEntity.status(status)
                .body(new ApiError(status.value(), status.getReasonPhrase(), message));
    }
}
