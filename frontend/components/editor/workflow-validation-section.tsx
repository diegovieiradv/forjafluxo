import React from "react";
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import type { ValidationResult, ValidationIssue } from "@/lib/api/endpoints";

interface Props {
  status: "idle" | "validating" | "success" | "results" | "error";
  result: ValidationResult | null;
  networkError: string | null;
  onValidate: () => void;
  onNavigateToNode?: (nodeId: string) => void;
}

export function WorkflowValidationSection({
  status,
  result,
  networkError,
  onValidate,
  onNavigateToNode,
}: Props) {
  const errors = result?.errors ?? [];
  const warnings = result?.warnings ?? [];

  return (
    <div className="border-t border-border pt-4 mt-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-foreground">Validação do Workflow</h3>
        <button
          type="button"
          onClick={onValidate}
          disabled={status === "validating"}
          className="inline-flex items-center gap-2 rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:bg-foreground/90 disabled:opacity-50 transition-colors"
        >
          {status === "validating" ? (<><Loader2 className="h-3.5 w-3.5 animate-spin" />Validando…</>) : (<>Validar</>)}
        </button>
      </div>
      {status === "success" && (
        <div className="flex items-center gap-2 rounded-md bg-green-50 dark:bg-green-950/20 px-3 py-2.5 text-sm text-green-800 dark:text-green-200">
          <CheckCircle2 className="h-4 w-4" />
          <span>Validação concluída sem erros.</span>
        </div>
      )}
      {status === "results" && (
        <div className="space-y-3">
          {errors.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-red-600 dark:text-red-400 mb-1.5 flex items-center gap-1.5">Erro ({errors.length})</div>
              <ul className="space-y-1">
                {errors.map((issue: ValidationIssue, i: number) => {
                  const nodeId = issue.nodeId;
                  const hasNodeId = nodeId !== null && nodeId !== undefined;
                  return (
                    <li key={i} className="rounded-md bg-red-50 dark:bg-red-950/10 px-3 py-2 text-xs text-red-800 dark:text-red-200">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{issue.message}</p>
                          <p className="text-[10px] text-red-600/70 dark:text-red-300/60 mt-0.5">{issue.code}</p>
                        </div>
                        {hasNodeId && (
                          <button type="button" onClick={() => onNavigateToNode?.(nodeId)}
                            className="inline-flex items-center gap-1 rounded bg-red-100 dark:bg-red-900/30 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-900/50 shrink-0">
                            <ArrowRight className="h-2.5 w-2.5" />Ver nó
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {warnings.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1.5 flex items-center gap-1.5">Aviso ({warnings.length})</div>
              <ul className="space-y-1">
                {warnings.map((issue: ValidationIssue, i: number) => {
                  const nodeId = issue.nodeId;
                  const hasNodeId = nodeId !== null && nodeId !== undefined;
                  return (
                    <li key={i} className="rounded-md bg-amber-50 dark:bg-amber-950/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{issue.message}</p>
                          <p className="text-[10px] text-amber-600/70 dark:text-amber-300/60 mt-0.5">{issue.code}</p>
                        </div>
                        {hasNodeId && (
                          <button type="button" onClick={() => onNavigateToNode?.(nodeId)}
                            className="inline-flex items-center gap-1 rounded bg-amber-100 dark:bg-amber-900/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900/30 shrink-0">
                            <ArrowRight className="h-2.5 w-2.5" />Ver nó
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
      {status === "error" && networkError && (
        <div className="rounded-md bg-red-50 dark:bg-red-950/20 px-3 py-2.5 text-xs text-red-800 dark:text-red-200">
          <div className="flex items-center gap-1.5 mb-1 font-medium"><AlertCircle className="h-3.5 w-3.5" />Falha na validação</div>
          <p>{networkError}</p>
        </div>
      )}
    </div>
  );
}