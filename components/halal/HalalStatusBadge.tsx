import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  FileCheck,
  FileText,
  HelpCircle,
  Split,
} from "lucide-react";
import type {
  DishHalalStatus,
  EvidenceType,
  RestaurantHalalStatus,
} from "@/types";
import { cn } from "@/lib/utils/cn";

/**
 * Separate explicit components for restaurant-level and dish-level halal badges.
 * STRICT RULE: Zero green on any halal result. Positive-evidence statuses use
 * calm neutral surfaces with monochrome icons and provenance labels.
 */

const RESTAURANT_HALAL_LABELS: Readonly<Record<RestaurantHalalStatus, string>> = {
  fully_halal_verified: "Fully halal (verified)",
  partially_halal: "Partially halal",
  halal_meat_confirmed: "Halal meat confirmed",
  not_halal: "Not halal",
  unknown: "Halal status unknown",
};

const DISH_HALAL_LABELS: Readonly<Record<DishHalalStatus, string>> = {
  halal_verified: "Halal verified",
  halal_ingredients_confirmed: "Halal ingredients confirmed",
  potential_concern: "Potential halal concern",
  not_halal: "Not halal",
  unknown: "Unknown",
};

export function RestaurantHalalBadge({
  status,
  className,
}: {
  status: RestaurantHalalStatus;
  className?: string;
}) {
  const label = RESTAURANT_HALAL_LABELS[status];

  if (status === "fully_halal_verified") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-neutral-status-text bg-neutral-status-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-ink-primary",
          className,
        )}
      >
        <BadgeCheck className="mt-px size-3.5 shrink-0 text-ink-primary" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
      </span>
    );
  }

  if (status === "partially_halal") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-neutral-status-border bg-neutral-status-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-neutral-status-text",
          className,
        )}
      >
        <Split className="mt-px size-3.5 shrink-0 text-neutral-status-text" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
      </span>
    );
  }

  if (status === "halal_meat_confirmed") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-neutral-status-border bg-neutral-status-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-neutral-status-text",
          className,
        )}
      >
        <FileCheck className="mt-px size-3.5 shrink-0 text-neutral-status-text" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
      </span>
    );
  }

  if (status === "not_halal") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-risk-border bg-risk-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-risk-text",
          className,
        )}
      >
        <Ban className="mt-px size-3.5 shrink-0 text-risk-accent" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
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
      <HelpCircle className="mt-px size-3.5 shrink-0 text-unknown-text" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0 break-words">{label}</span>
    </span>
  );
}

export function DishHalalBadge({
  status,
  evidenceType,
  className,
}: {
  status: DishHalalStatus;
  evidenceType?: EvidenceType;
  className?: string;
}) {
  const inferredSuffix = evidenceType === "inferred" ? " · Inferred" : "";
  const label = `${DISH_HALAL_LABELS[status]}${inferredSuffix}`;

  if (status === "halal_verified") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-neutral-status-text bg-neutral-status-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-ink-primary",
          className,
        )}
      >
        <BadgeCheck className="mt-px size-3.5 shrink-0 text-ink-primary" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
      </span>
    );
  }

  if (status === "halal_ingredients_confirmed") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-neutral-status-border bg-neutral-status-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-neutral-status-text",
          className,
        )}
      >
        <FileText className="mt-px size-3.5 shrink-0 text-neutral-status-text" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
      </span>
    );
  }

  if (status === "potential_concern") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-caution-border bg-caution-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-caution-text",
          className,
        )}
      >
        <AlertTriangle className="mt-px size-3.5 shrink-0 text-caution-accent" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
      </span>
    );
  }

  if (status === "not_halal") {
    return (
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-[4px] border border-risk-border bg-risk-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-risk-text",
          className,
        )}
      >
        <Ban className="mt-px size-3.5 shrink-0 text-risk-accent" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{label}</span>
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
      <HelpCircle className="mt-px size-3.5 shrink-0 text-unknown-text" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0 break-words">{label}</span>
    </span>
  );
}
