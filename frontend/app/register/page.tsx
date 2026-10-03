"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { SessionLoading } from "@/components/auth/session-loading";
import { Button } from "@/components/ui/button";
import { isApiError, toFriendlyError } from "@/lib/api/errors";

/** Espelha `@Email` do backend (validação básica de formato). */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Espelha `@Size(max=100)` do `displayName`. */
const MAX_DISPLAY_NAME = 100;

const PASSWORD_HINT =
  "Mínimo de 8 caracteres, com pelo menos uma letra maiúscula, uma minúscula e um número.";

const PASSWORD_RULE =
  "A senha deve ter de 8 a 128 caracteres e conter ao menos uma letra maiúscula, uma minúscula e um número.";

interface FieldErrors {
  email?: string;
  displayName?: string;
  password?: string;
}

function isStrongPassword(value: string): boolean {
  return (
    value.length >= 8 &&
    value.length <= 128 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value)
  );
}

export default function RegisterPage() {
  const { status, register } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Redirect inverso: quem já está autenticado não precisa criar conta.
  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  if (status !== "unauthenticated") return <SessionLoading />;

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (!trimmedEmail) {
      errors.email = "Informe o e-mail.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = "Informe um e-mail válido.";
    }

    if (trimmedName.length > MAX_DISPLAY_NAME) {
      errors.displayName = `Informe no máximo ${MAX_DISPLAY_NAME} caracteres.`;
    }

    if (!password) {
      errors.password = "Informe a senha.";
    } else if (!isStrongPassword(password)) {
      errors.password = PASSWORD_RULE;
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Prevenção de double-submit: enquanto estiver enviando, ignora o evento.
    if (submitting) return;

    const errors = validate();
    setFieldErrors(errors);
    setApiError(null);
    if (errors.email || errors.displayName || errors.password) return;

    const trimmedName = displayName.trim();

    setSubmitting(true);
    try {
      await register({
        email: email.trim(),
        password,
        // Opcional: não envia o campo em branco para o backend.
        ...(trimmedName ? { displayName: trimmedName } : {}),
      });
      // O backend NÃO autentica no registro — o usuário entra em seguida.
      router.replace("/login?registered=1");
    } catch (cause) {
      if (isApiError(cause) && cause.status === 409) {
        setApiError("Este e-mail já está cadastrado.");
      } else {
        setApiError(toFriendlyError(cause));
      }
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Criar conta"
      description="Cadastre-se para começar a criar e executar workflows."
      footer={
        <>
          Já tem uma conta?{" "}
          <Link
            href="/login"
            className="font-medium text-accent transition-colors hover:text-accent-hover"
          >
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {apiError ? (
          <p
            role="alert"
            className="rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-sm leading-6 text-error"
          >
            {apiError}
          </p>
        ) : null}

        <AuthField
          id="email"
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          value={email}
          error={fieldErrors.email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <AuthField
          id="displayName"
          label="Nome"
          type="text"
          autoComplete="name"
          maxLength={MAX_DISPLAY_NAME}
          placeholder="Como você quer ser chamado"
          hint="Opcional."
          value={displayName}
          error={fieldErrors.displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />

        <AuthField
          id="password"
          label="Senha"
          type="password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <Button type="submit" disabled={submitting} aria-busy={submitting}>
          {submitting ? "Criando conta…" : "Criar conta"}
        </Button>
      </form>
    </AuthShell>
  );
}
