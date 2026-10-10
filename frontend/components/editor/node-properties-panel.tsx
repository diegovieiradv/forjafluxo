"use client";

import { useCallback, useEffect, useState } from "react";
import { MousePointerClick, Plus, Trash2, X } from "lucide-react";
import { AuthField } from "@/components/auth/auth-field";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CONDITION_OPERATORS,
  FLOW_NODE_CATALOG,
  HTTP_METHODS,
  MAX_HEADER_COUNT,
  type ConditionOperator,
  type FlowNode,
  type FlowNodeCategory,
  type FlowNodeData,
} from "./flow-node-types";
import {
  validateNodeConfig,
  type FieldErrors,
  type NodeConfigPatch,
  type NodeConfigValidation,
} from "./flow-rules";

export interface NodePropertiesPanelProps {
  /** Seleção é DERIVADA daqui: o painel nunca duplica o estado do nó. */
  nodes: FlowNode[];
  /** Aplica um patch no nó alvo — o estado vive no workspace. */
  onUpdateConfig: (nodeId: string, patch: NodeConfigPatch) => void;
  /** Drawer aberto. Abaixo de `lg` controla o drawer; em `lg+` é coluna estática. */
  open: boolean;
  /** Fecha o drawer sem tocar no estado do cabeçalho. */
  onClose: () => void;
}

/** Rótulo PT-BR das categorias, com o tom do Badge correspondente. */
const CATEGORY_META: Record<FlowNodeCategory, { label: string; tone: BadgeTone }> = {
  trigger: { label: "Gatilho", tone: "accent" },
  action: { label: "Ação", tone: "neutral" },
  logic: { label: "Lógica", tone: "warning" },
};

/** Rótulo PT-BR dos operadores; o VALUE gravado continua sendo o enum. */
const OPERATOR_LABELS: Record<ConditionOperator, string> = {
  equals: "é igual a",
  not_equals: "é diferente de",
  contains: "contém",
  greater_than: "é maior que",
  less_than: "é menor que",
};

/**
 * Mescla os erros RECALCULADOS para os campos pedidos, preservando os demais.
 * `fields` são prefixos exatos (ex.: `"headers.2.key"`): a chave atual sai e a
 * versão recalculada entra — vazia, quando o campo passou a ser válido.
 */
function mergeFieldErrors(
  current: FieldErrors,
  result: NodeConfigValidation,
  fields: readonly string[],
): FieldErrors {
  const owns = (key: string) => fields.some((field) => key === field || key.startsWith(`${field}.`));

  const next: FieldErrors = {};
  for (const [key, message] of Object.entries(current)) {
    if (!owns(key)) next[key] = message;
  }
  if (!result.ok) {
    for (const [key, message] of Object.entries(result.errors)) {
      if (owns(key)) next[key] = message;
    }
  }
  return next;
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  onBlur: () => void;
  error?: string;
}

/** Select acessível (label real + erro anunciado), no mesmo padrão do `AuthField`. */
function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  onBlur,
  error,
}: SelectFieldProps<T>) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          // Os options vêm EXCLUSIVAMENTE de `options` (enum oficial), então o
          // valor devolvido pelo DOM é sempre do union pedido.
          onChange(event.target.value as T);
        }}
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={[
          "h-11 w-full rounded-lg border bg-surface-raised px-3 text-sm text-foreground",
          // O tema global não define color-scheme; sem isto o select nativo
          // fica com opções claras sobre o fundo escuro.
          "[color-scheme:dark] transition-colors",
          error ? "border-error" : "border-border focus:border-accent",
        ].join(" ")}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs leading-5 text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface TextAreaFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
}

/** Área de texto no mesmo padrão do `AuthField` (rótulo + erro anunciado). */
function TextAreaField({ id, label, value, onChange, onBlur, error }: TextAreaFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={[
          "min-h-20 w-full rounded-lg border bg-surface-raised px-3 py-2 text-sm text-foreground",
          "placeholder:text-foreground-muted transition-colors",
          error ? "border-error" : "border-border focus:border-accent",
        ].join(" ")}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs leading-5 text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface NodePropertiesFormProps {
  /** Nó selecionado; o componente é remontado por `key={node.id}`. */
  node: FlowNode;
  onUpdateConfig: (nodeId: string, patch: NodeConfigPatch) => void;
}

/**
 * Formulário do nó selecionado. SEM botão de salvar: cada edição vira patch
 * imediato no workspace. Os erros são LOCAIS ao campo e renascem limpos a
 * cada troca de nó (o `key` no pai força a remontagem).
 */
function NodePropertiesForm({ node, onUpdateConfig }: NodePropertiesFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const config = node.data;
  const definition = FLOW_NODE_CATALOG[node.type];
  const category = CATEGORY_META[definition.category];

  /** Edição imediata; revalida ao vivo APENAS campos que já estão com erro. */
  const commit = useCallback(
    (patch: NodeConfigPatch) => {
      onUpdateConfig(node.id, patch);

      const editedFields = Object.keys(patch);
      const hasOwnError = Object.keys(errors).some((key) =>
        editedFields.some((field) => key === field || key.startsWith(`${field}.`)),
      );
      if (!hasOwnError) return;

      // O estado do React Flow ainda não re-renderizou: o próximo valor é
      // calculado aqui só para a validação (cast documentado: patch × union).
      const next = { ...config, ...patch } as FlowNodeData;
      setErrors((current) => mergeFieldErrors(current, validateNodeConfig(next), editedFields));
    },
    [config, errors, node.id, onUpdateConfig],
  );

  /** Valida o campo no blur, a partir do valor já commitado no estado do grafo. */
  const validateField = useCallback(
    (field: string) => {
      setErrors((current) => mergeFieldErrors(current, validateNodeConfig(config), [field]));
    },
    [config],
  );

  /** Mudança estrutural (add/remover header): revalida a configuração inteira. */
  const revalidateAll = useCallback(
    (next: FlowNodeData) => {
      const result = validateNodeConfig(next);
      setErrors(result.ok ? {} : result.errors);
    },
    [],
  );

  return (
    <>
      {/* Identidade do tipo: o rótulo do catálogo acima dos campos — o campo
          "Nome exibido" abaixo é o que muda no card do canvas. */}
      <div className="flex flex-col gap-2 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <definition.Icon aria-hidden="true" className="h-4 w-4 text-foreground-secondary" />
          <span className="text-sm font-medium text-foreground">{definition.label}</span>
          <Badge tone={category.tone}>{category.label}</Badge>
        </div>
        <p className="text-xs leading-5 text-foreground-muted">{definition.description}</p>
      </div>

      <div className="flex flex-col gap-4 pt-4">
        <AuthField
          id="config-label"
          label="Nome exibido"
          value={config.label}
          error={errors.label ?? null}
          onChange={(event) => commit({ label: event.target.value })}
          onBlur={() => validateField("label")}
        />

        {/* A Requisição HTTP não expõe descrição: a configuração é a chamada em si. */}
        {config.type !== "httpRequest" ? (
          <TextAreaField
            id="config-description"
            label="Descrição"
            value={config.description ?? ""}
            error={errors.description}
            onChange={(value) => commit({ description: value })}
            onBlur={() => validateField("description")}
          />
        ) : null}

        {config.type === "webhookTrigger" ? (
          <SelectField
            id="config-http-method"
            label="Método HTTP"
            value={config.httpMethod}
            options={HTTP_METHODS.map((method) => ({ value: method, label: method }))}
            error={errors.httpMethod}
            onChange={(value) => commit({ httpMethod: value })}
            onBlur={() => validateField("httpMethod")}
          />
        ) : null}

        {config.type === "httpRequest" ? (
          <>
            <AuthField
              id="config-url"
              label="URL"
              type="url"
              placeholder="https://api.exemplo.com"
              value={config.url}
              error={errors.url ?? null}
              onChange={(event) => commit({ url: event.target.value })}
              onBlur={() => validateField("url")}
            />

            <SelectField
              id="config-http-method"
              label="Método HTTP"
              value={config.httpMethod}
              options={HTTP_METHODS.map((method) => ({ value: method, label: method }))}
              error={errors.httpMethod}
              onChange={(value) => commit({ httpMethod: value })}
              onBlur={() => validateField("httpMethod")}
            />

            <AuthField
              id="config-timeout"
              label="Timeout (ms)"
              type="number"
              min={1}
              max={300_000}
              value={config.timeoutMs}
              error={errors.timeoutMs ?? null}
              onChange={(event) => {
                const parsed = Number(event.target.value);
                // Limpar o campo vira 0 (o erro aparece no blur); texto não
                // numérico não sobrevive ao `type="number"`.
                commit({ timeoutMs: Number.isFinite(parsed) ? parsed : 0 });
              }}
              onBlur={() => validateField("timeoutMs")}
            />

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-foreground">Headers</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const next: FlowNodeData = {
                      ...config,
                      headers: [...config.headers, { key: "", value: "" }],
                    };
                    commit({ headers: next.headers });
                    revalidateAll(next);
                  }}
                  disabled={config.headers.length >= MAX_HEADER_COUNT}
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Adicionar header
                </Button>
              </div>

              {errors.headers ? (
                <p role="alert" className="text-xs leading-5 text-error">
                  {errors.headers}
                </p>
              ) : null}

              {config.headers.length === 0 ? (
                <p className="text-xs leading-5 text-foreground-muted">
                  Nenhum header customizado.
                </p>
              ) : null}

              {config.headers.map((header, index) => (
                <div key={index} className="flex items-start gap-2 rounded-lg border border-border bg-surface-raised p-3">
                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <AuthField
                      id={`config-header-key-${index}`}
                      label="Chave"
                      value={header.key}
                      error={errors[`headers.${index}.key`] ?? null}
                      onChange={(event) => {
                        const key = event.target.value;
                        commit({
                          headers: config.headers.map((item, i) =>
                            i === index ? { ...item, key } : item,
                          ),
                        });
                      }}
                      onBlur={() => validateField(`headers.${index}.key`)}
                    />
                    <AuthField
                      id={`config-header-value-${index}`}
                      label="Valor"
                      value={header.value}
                      error={errors[`headers.${index}.value`] ?? null}
                      onChange={(event) => {
                        const value = event.target.value;
                        commit({
                          headers: config.headers.map((item, i) =>
                            i === index ? { ...item, value } : item,
                          ),
                        });
                      }}
                      onBlur={() => validateField(`headers.${index}.value`)}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="md"
                    aria-label={`Remover header ${index + 1}`}
                    onClick={() => {
                      const next: FlowNodeData = {
                        ...config,
                        headers: config.headers.filter((_, i) => i !== index),
                      };
                      commit({ headers: next.headers });
                      revalidateAll(next);
                    }}
                    className="shrink-0"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {config.type === "condition" ? (
          <>
            <AuthField
              id="config-field"
              label="Campo"
              placeholder="status"
              value={config.field}
              error={errors.field ?? null}
              onChange={(event) => commit({ field: event.target.value })}
              onBlur={() => validateField("field")}
            />

            <SelectField
              id="config-operator"
              label="Operador"
              value={config.operator}
              options={CONDITION_OPERATORS.map((operator) => ({
                value: operator,
                label: OPERATOR_LABELS[operator],
              }))}
              error={errors.operator}
              onChange={(value) => commit({ operator: value })}
              onBlur={() => validateField("operator")}
            />

            <AuthField
              id="config-value"
              label="Valor"
              placeholder="aprovado"
              value={config.value}
              error={errors.value ?? null}
              onChange={(event) => commit({ value: event.target.value })}
              onBlur={() => validateField("value")}
            />
          </>
        ) : null}
      </div>
    </>
  );
}

/**
 * Painel de configuração do nó selecionado.
 *
 * Comportamento responsivo espelha o `NodeLibrary`:
 *   < lg   drawer à direita (translate + backdrop), fechável por toggle/Escape;
 *   >= lg  coluna estática, sempre visível (mostra o estado vazio sem seleção).
 */
export function NodePropertiesPanel({
  nodes,
  onUpdateConfig,
  open,
  onClose,
}: NodePropertiesPanelProps) {
  // Caminho único de fechamento: fecha o drawer e devolve o foco ao botão que
  // o abriu. `useCallback` mantém a identidade estável entre renders.
  const closeAndRefocus = useCallback(() => {
    onClose();
    document.getElementById("node-properties-toggle")?.focus();
  }, [onClose]);

  // Escape fecha o drawer e devolve o foco ao botão que o abriu.
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeAndRefocus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, closeAndRefocus]);

  // Drawer aberto em viewport estreito: fecha ao cruzar o breakpoint do desktop,
  // onde o painel volta a ser apenas a coluna estática.
  useEffect(() => {
    if (!open) return;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) onClose();
    };

    desktopQuery.addEventListener("change", handleViewportChange);
    return () => desktopQuery.removeEventListener("change", handleViewportChange);
  }, [open, onClose]);

  const selectedNode = nodes.find((node) => node.selected);

  return (
    <>
      {/* Fundo escurecido do drawer (apenas < lg). Decorativo: não recebe foco. */}
      <div
        aria-hidden="true"
        onClick={closeAndRefocus}
        className={`fixed inset-0 z-40 bg-black/70 transition-opacity duration-200 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        id="node-properties"
        aria-label="Configuração do nó"
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col border-l border-border bg-surface",
          "transition-[transform,visibility] duration-200",
          "lg:visible lg:static lg:z-auto lg:max-w-none lg:translate-x-0",
          // `invisible` com o drawer fechado tira o painel do fluxo de foco
          // sem esconder a coluna no desktop (lg:visible).
          open ? "visible translate-x-0" : "invisible translate-x-full",
        ].join(" ")}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">Configuração do nó</h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Fechar configuração"
            onClick={closeAndRefocus}
            className="shrink-0 lg:hidden"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>

        {selectedNode ? (
          // `key` por nó: os erros LOCAIS do formulário renascem limpos quando
          // a seleção muda ou o nó é removido.
          <div className="flex-1 overflow-y-auto p-4">
            <NodePropertiesForm
              key={selectedNode.id}
              node={selectedNode}
              onUpdateConfig={onUpdateConfig}
            />
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center p-4">
            <EmptyState
              icon={<MousePointerClick aria-hidden="true" className="h-6 w-6" />}
              title="Selecione um node para configurar."
              description="Clique em um nó no canvas para editar a configuração dele aqui."
            />
          </div>
        )}
      </aside>
    </>
  );
}
