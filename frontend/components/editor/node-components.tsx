"use client";

import { Handle, Position, type NodeProps, type NodeTypes } from "@xyflow/react";
import {
  FLOW_NODE_CATALOG,
  HANDLE_IN,
  HANDLE_OUT,
  type FlowNode,
  type FlowNodeDefinition,
} from "./flow-node-types";
import { NodeValidationBadge } from "./node-validation-badge";

/**
 * Cards dos nós do canvas.
 *
 * Distinção entre tipos: ícone + rótulo de texto sempre; a cor é pista
 * secundária (gatilhos em accent, condição em warning, ação em foreground) —
 * assim a leitura do canvas não depende exclusivamente de cor.
 */
interface FlowNodeCardProps extends NodeProps<FlowNode> {
  definition: FlowNodeDefinition;
}

function FlowNodeCard({ definition, data, selected }: FlowNodeCardProps) {
  const { Icon, category, hasInput, hasOutput } = definition;

  return (
    <div
      className={[
        "w-48 rounded-lg border bg-surface px-3 py-2.5 shadow-sm relative",
        selected
          ? "border-accent ring-2 ring-accent/40"
          : "border-border hover:border-foreground-muted",
      ].join(" ")}
    >
      {/* Badge de validação - posicionado no canto superior direito */}
      <NodeValidationBadge
        errors={data.validationErrors ?? 0}
        warnings={data.validationWarnings ?? 0}
      />
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={[
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-raised",
            category === "trigger"
              ? "text-accent"
              : category === "logic"
                ? "text-warning"
                : "text-foreground",
          ].join(" ")}
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 truncate text-sm font-medium text-foreground">{data.label}</span>
      </div>

      {/* Entrada à esquerda / saída à direita, conforme o catálogo. Os ids são
          as constantes HANDLE_IN/HANDLE_OUT, as mesmas usadas na validação. */}
      {hasInput ? <Handle type="target" position={Position.Left} id={HANDLE_IN} /> : null}
      {hasOutput ? <Handle type="source" position={Position.Right} id={HANDLE_OUT} /> : null}
    </div>
  );
}

/*
 * Um componente por tipo (mesmo que todos deleguem ao mesmo card): nome próprio
 * ajuda no React DevTools e permite que um tipo ganhe comportamento próprio sem
 * tocar nos demais.
 */
export function ManualTriggerNode(props: NodeProps<FlowNode>) {
  return <FlowNodeCard {...props} definition={FLOW_NODE_CATALOG.manualTrigger} />;
}

export function WebhookTriggerNode(props: NodeProps<FlowNode>) {
  return <FlowNodeCard {...props} definition={FLOW_NODE_CATALOG.webhookTrigger} />;
}

export function HttpRequestNode(props: NodeProps<FlowNode>) {
  return <FlowNodeCard {...props} definition={FLOW_NODE_CATALOG.httpRequest} />;
}

export function ConditionNode(props: NodeProps<FlowNode>) {
  return <FlowNodeCard {...props} definition={FLOW_NODE_CATALOG.condition} />;
}

/**
 * Constante de MÓDULO: um objeto novo a cada render faria o React Flow
 * ressincronizar o store infinitamente. Nunca criar `nodeTypes` dentro do
 * componente que renderiza o canvas.
 */
export const nodeTypes: NodeTypes = {
  manualTrigger: ManualTriggerNode,
  webhookTrigger: WebhookTriggerNode,
  httpRequest: HttpRequestNode,
  condition: ConditionNode,
};