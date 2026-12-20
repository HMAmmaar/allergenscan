import { ExternalLink } from "lucide-react";
import type { HalalVerificationLevel, RestaurantHalalAssessment } from "@/types";
import { SOURCE_SCOPE_LABELS, SOURCE_TYPE_LABELS } from "@/lib/utils/format";
import { RestaurantHalalBadge } from "./HalalStatusBadge";

const VERIFICATION_LABELS: Readonly<Record<HalalVerificationLevel, string>> = {
  formal_certification: "Formal third-party certification",
  restaurant_statement: "Restaurant self-declaration (not certified)",
  ingredient_only: "Ingredient review only",
  inferred: "Inferred (unverified)",
  unknown: "Verification level unknown",
};

export function RestaurantHalalPanel({
  assessment,
}: {
  assessment: RestaurantHalalAssessment;
}) {
  const claim = assessment.claim;

  return (
    <section
      aria-labelledby="restaurant-halal-heading"
      className="rounded-[8px] border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="restaurant-halal-heading"
          className="text-[15px] leading-[22px] font-semibold tracking-[-0.01em] text-ink-primary"
        >
          Halal status (restaurant level)
        </h2>
        <RestaurantHalalBadge status={assessment.status} />
      </div>

      <p className="mt-2 text-[13px] leading-[18px] text-ink-secondary">
        {assessment.evidence ??
          "No branch-level halal certification or supplier statement is available."}
      </p>

      {claim ? (
        <dl className="mt-3 divide-y divide-border border-t border-border text-[13px] leading-[18px]">
          <div className="grid grid-cols-[minmax(0,120px)_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink-secondary">Verification</dt>
            <dd className="min-w-0 break-words text-ink-primary">
              {VERIFICATION_LABELS[claim.verificationLevel]}
              {claim.certifyingBody ? ` · ${claim.certifyingBody}` : ""}
            </dd>
          </div>
          <div className="grid grid-cols-[minmax(0,120px)_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink-secondary">Verified scope</dt>
            <dd className="min-w-0 break-words text-ink-primary">
              {claim.verifiedScopeDescription}
            </dd>
          </div>
          <div className="grid grid-cols-[minmax(0,120px)_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink-secondary">Source &amp; level</dt>
            <dd className="min-w-0 break-words text-ink-primary">
              {claim.sourceLabel} ({SOURCE_SCOPE_LABELS[claim.scope]} ·{" "}
              {SOURCE_TYPE_LABELS[claim.sourceType]})
              {claim.sourceUrl ? (
                <a
                  href={claim.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1.5 inline-flex items-center gap-0.5 text-ink-secondary underline underline-offset-2 hover:text-ink-primary"
                >
                  <span>View</span>
                  <ExternalLink className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </a>
              ) : null}
            </dd>
          </div>
          {claim.dateChecked ? (
            <div className="grid grid-cols-[minmax(0,120px)_minmax(0,1fr)] gap-3 py-2">
              <dt className="text-ink-secondary">Date checked</dt>
              <dd className="font-mono text-[11px] leading-4 text-ink-primary tabular-nums">
                {claim.dateChecked}
              </dd>
            </div>
          ) : null}
          <div className="grid grid-cols-[minmax(0,120px)_minmax(0,1fr)] gap-3 pt-2">
            <dt className="text-ink-secondary">Uncertainty</dt>
            <dd className="min-w-0 break-words text-ink-secondary">
              {claim.remainingUncertainty}
            </dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
