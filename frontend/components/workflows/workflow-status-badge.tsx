import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { WorkflowStatus } from "@/lib/api/endpoints";

/**
 * Tom do selo por status do backend.
 *  - DRAFT    (pendente)  -> warning
 *  - ACTIVE   (em uso)    -> success
 *  - ARCHIVED (inerte)    -> neutral
 * O rótulo exibido é o código do contrato (`DRAFT`/`ACTIVE`/`ARCHIVED`),
 * sem tradução, para bater com o que a API devolve.
 */
const STATUS_TONE: Record<WorkflowStatus, BadgeTone> = {
  DRAFT: "warning",
  ACTIVE: "success",
  ARCHIVED: "neutral",
};

export interface WorkflowStatusBadgeProps {
  status: WorkflowStatus;
  className?: string;
}

/** Badge de status de um workflow, usada na lista e no detalhe. */
export function WorkflowStatusBadge({ status, className = "" }: WorkflowStatusBadgeProps) {
  return (
    <Badge tone={STATUS_TONE[status]} className={className}>
      {status}
    </Badge>
  );
}
