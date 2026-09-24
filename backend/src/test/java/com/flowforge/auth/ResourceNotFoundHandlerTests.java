package com.flowforge.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.flowforge.auth.exception.AuthExceptionHandler;
import com.flowforge.auth.exception.ResourceNotFoundException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Política 404 anti-enumeração: ResourceNotFoundException → 404 JSON no mesmo
 * formato ApiError {status, error, message}, com mensagem genérica fixa.
 *
 * Usa um controller de teste (não exposto, fora do scan de produção) + o
 * AuthExceptionHandler real — nenhum endpoint artificial de domínio é criado.
 */
class ResourceNotFoundHandlerTests {

    private MockMvc mockMvc;

    /** Controller de teste mínimo: só lança a exceção para exercitar o advice. */
    @RestController
    static class ProbeController {
        @GetMapping("/probe/resource-not-found")
        void trigger() {
            throw new ResourceNotFoundException();
        }
    }

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new ProbeController())
                .setControllerAdvice(new AuthExceptionHandler())
                .build();
    }

    @Test
    void resourceNotFoundReturns404WithApiErrorJsonFormat() throws Exception {
        mockMvc.perform(get("/probe/resource-not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Resource not found"));
    }

    @Test
    void resourceNotFoundMessageIsGenericWithoutResourceDetails() throws Exception {
        // mensagem nunca interpola id/detalhes do recurso (anti-enumeração)
        ResourceNotFoundException ex = new ResourceNotFoundException();
        org.assertj.core.api.Assertions.assertThat(ex.getMessage())
                .isEqualTo("Resource not found")
                .doesNotContain("id", "UUID");
    }
}
