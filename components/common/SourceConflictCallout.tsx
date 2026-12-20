import { AlertTriangle, ExternalLink } from "lucide-react";
import type { SourceConflict, SourceScope, SourceType } from "@/types";

const SCOPE_LABELS: Readonly<Record<SourceScope, string>> = {
  branch: "Branch-specific",
  regional: "Regional",
  chain: "Chain-wide",
  unknown: "Scope unknown",
};

const SOURCE_TYPE_LABELS: Readonly<Record<SourceType, string>> = {
  official: "Official source",
  third_party: "Third-party source",
  user_uploaded: "User upload",
  unknown: "Unknown source",
};

export function SourceConflictCallout({
  conflict,
}: {
  conflict: SourceConflict;
}) {
  return (
    <section
      aria-label={`Source conflict: ${conflict.subject}`}
      className="rounded-[8px] border border-l-[3px] border-caution-border border-l-caution-accent bg-caution-surface p-3.5"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-caution-accent"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] leading-5 font-semibold text-caution-text">
            Conflicting sources: {conflict.subject}
          </h3>
          <p className="mt-1 text-[13px] leading-[18px] text-caution-text">
            {conflict.summary} Confirm directly with staff before ordering.
          </p>
        </div>
      </div>

      <ul className="mt-3 divide-y divide-caution-border border-t border-caution-border">
        {conflict.claims.map((claim, index) => (
          <li
            key={`${conflict.id}-claim-${index}`}
            className="pt-2.5 pb-2.5 last:pb-0"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-caution-text">
              <span className="font-medium">{SCOPE_LABELS[claim.scope]}</span>
              <span aria-hidden="true">·</span>
              <span>{SOURCE_TYPE_LABELS[claim.sourceType]}</span>
              {claim.checkedAt ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {claim.checkedAt}
                  </span>
                </>
              ) : null}
            </div>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-primary">
              “{claim.claim}”
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-caution-text">
              <span className="min-w-0 break-words">{claim.sourceLabel}</span>
              {claim.sourceUrl ? (
                <a
                  href={claim.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 underline underline-offset-2 hover:text-ink-primary"
                >
                  <span>Source</span>
                  <ExternalLink className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </a>
              ) : null}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
