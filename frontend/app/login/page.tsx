"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { SessionLoading } from "@/components/auth/session-loading";
import { Button } from "@/components/ui/button";
import { toFriendlyError } from "@/lib/api/errors";

/** Formato básico de e-mail — a validação de negócio continua no backend. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  email?: string;
  password?: string;
}

export default function LoginPage() {
  const { status, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Feedback pós-cadastro (`/login?registered=1`).
  // Lido uma única vez no primeiro render (lazy initializer) em vez de `useEffect`:
  // no servidor não há `window`, e a saída só aparece depois do `authenticated`,
  // quando a hidratação já terminou — sem mismatch.
  const [notice] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("registered") === "1"
      ? "Cadastro realizado com sucesso. Entre com seu e-mail e senha."
      : null;
  });

  // Redirect inverso: quem já está autenticado não deve ver o login.
  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  // Inicializando (ou já autenticado, aguardando o replace): nada de formulário.
  if (status !== "unauthenticated") return <SessionLoading />;

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Informe o e-mail.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = "Informe um e-mail válido.";
    }

    if (!password) errors.password = "Informe a senha.";

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Prevenção de double-submit: enquanto estiver enviando, ignora o evento.
    if (submitting) return;

    const errors = validate();
    setFieldErrors(errors);
    setApiError(null);
    if (errors.email || errors.password) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
      // `submitting` permanece true: o botão fica desabilitado até a navegação.
    } catch (cause) {
      setApiError(toFriendlyError(cause));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Entrar"
      description="Acesse sua conta para ver e editar seus workflows."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link
            href="/register"
            className="font-medium text-accent transition-colors hover:text-accent-hover"
          >
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {notice ? (
          <p
            role="status"
            className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm leading-6 text-success"
          >
            {notice}
          </p>
        ) : null}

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
          id="password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <Button type="submit" disabled={submitting} aria-busy={submitting}>
          {submitting ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </AuthShell>
  );
}
