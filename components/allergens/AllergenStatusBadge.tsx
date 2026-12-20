import {
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Minus,
} from "lucide-react";
import type {
  AllergenStatus,
  EvidenceType,
  SourceCompleteness,
} from "@/types";
import { SOURCE_COMPLETENESS_LABELS } from "@/types";
import { cn } from "@/lib/utils/cn";

interface AllergenStatusBadgeProps {
  status: AllergenStatus;
  sourceCompleteness: SourceCompleteness;
  evidenceType?: EvidenceType;
  allergenName?: string;
  showCompleteness?: boolean;
  className?: string;
}

/**
 * Exact 4-status allergen badge. Strictly zero green styling.
 * Always pairs status colour with distinct icon + explicit text label.
 */
export function AllergenStatusBadge({
  status,
  sourceCompleteness,
  evidenceType,
  allergenName,
  showCompleteness = true,
  className,
}: AllergenStatusBadgeProps) {
  const prefix = allergenName ? `${allergenName}: ` : "";
  const inferredSuffix = evidenceType === "inferred" ? " · Inferred" : "";

  if (status === "contains") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-risk-border bg-risk-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-risk-text",
          className,
        )}
      >
        <AlertCircle
          className="mt-px size-3.5 shrink-0 text-risk-accent"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span className="min-w-0 break-words">
          {prefix}Contains{inferredSuffix}
        </span>
      </span>
    );
  }

  if (status === "may_contain") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-caution-border bg-caution-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-caution-text",
          className,
        )}
      >
        <AlertTriangle
          className="mt-px size-3.5 shrink-0 text-caution-accent"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span className="min-w-0 break-words">
          {prefix}May contain{inferredSuffix}
        </span>
      </span>
    );
  }

  if (status === "not_declared") {
    const qualifier = showCompleteness
      ? ` — ${SOURCE_COMPLETENESS_LABELS[sourceCompleteness]}`
      : "";
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-neutral-status-border bg-neutral-status-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-neutral-status-text",
          className,
        )}
      >
        <Minus
          className="mt-px size-3.5 shrink-0 text-neutral-status-text"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span className="min-w-0 break-words">
          {prefix}Not declared{qualifier}
          {inferredSuffix}
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "status-unknown-pattern inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-dashed border-unknown-border px-2 py-0.5 text-[12px] leading-4 font-medium text-unknown-text",
        className,
      )}
    >
      <HelpCircle
        className="mt-px size-3.5 shrink-0 text-unknown-text"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="min-w-0 break-words">
        {prefix}Unknown{inferredSuffix}
      </span>
    </span>
  );
}
