import React from "react";
import { AlertCircle, AlertTriangle } from "lucide-react";

export interface NodeValidationBadgeProps {
  errors: number;
  warnings: number;
}

export function NodeValidationBadge({ errors, warnings }: NodeValidationBadgeProps) {
  const hasError = errors > 0;
  const hasWarning = warnings > 0 && !hasError;

  if (!hasError && !hasWarning) return null;

  return (
    <div
      className={
        "absolute -top-1.5 -right-1.5 z-50 pointer-events-none select-none"
        + (hasError
            ? " bg-red-600 text-white"
            : " bg-amber-500 text-amber-950")
        + " rounded-full px-1.5 py-0.5 text-[9px] font-bold shadow-md border border-background/20 flex items-center gap-0.5"
      }
      title={hasError ? `${errors} erro${errors > 1 ? "s" : ""}` : `${warnings} aviso${warnings > 1 ? "s" : ""}`}
    >
      {hasError ? <AlertCircle className="h-2 w-2" /> : <AlertTriangle className="h-2 w-2" />}
      <span className="leading-none">{hasError ? errors : warnings}</span>
    </div>
  );
}
