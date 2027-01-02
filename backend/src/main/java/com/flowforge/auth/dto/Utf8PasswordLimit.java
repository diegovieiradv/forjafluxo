package com.flowforge.auth.dto;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.nio.charset.StandardCharsets;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/** Limite do BCrypt aplicado exclusivamente ao campo password no cadastro. */
@Documented
@Target({ElementType.FIELD, ElementType.METHOD, ElementType.PARAMETER,
        ElementType.ANNOTATION_TYPE, ElementType.TYPE_USE})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = Utf8PasswordLimit.Validator.class)
public @interface Utf8PasswordLimit {

    String message() default "must be at most 72 bytes in UTF-8";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<Utf8PasswordLimit, String> {
        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            // Nulo/vazio permanecem sob responsabilidade das restrições existentes.
            return value == null || value.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
    }
}
