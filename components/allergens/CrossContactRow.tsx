import { AlertTriangle, Info } from "lucide-react";
import type { CrossContactAssessment } from "@/types";
import { CROSS_CONTACT_UNAVAILABLE_TEXT } from "@/types";
import { getAllergenLabel } from "@/lib/utils/format";

export function CrossContactRow({
  assessment,
}: {
  assessment: CrossContactAssessment;
}) {
  if (assessment.status === "explicit_risk") {
    return (
      <div className="rounded-[6px] border border-caution-border bg-caution-surface px-3 py-2 text-[13px] leading-[18px] text-caution-text">
        <div className="flex items-start gap-2">
          <AlertTriangle
            className="mt-0.5 size-3.5 shrink-0 text-caution-accent"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="font-medium">Cross-contact risk stated</p>
            {assessment.evidence ? (
              <p className="mt-0.5 text-ink-primary">{assessment.evidence}</p>
            ) : null}
            {assessment.affectedAllergens.length > 0 ? (
              <p className="mt-1 text-[12px] text-caution-text">
                Mentioned:{" "}
                {assessment.affectedAllergens.map(getAllergenLabel).join(", ")}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (assessment.status === "explicit_precaution") {
    return (
      <div className="rounded-[6px] border border-neutral-status-border bg-neutral-status-surface px-3 py-2 text-[13px] leading-[18px] text-neutral-status-text">
        <div className="flex items-start gap-2">
          <Info
            className="mt-0.5 size-3.5 shrink-0 text-neutral-status-text"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="font-medium">Source kitchen precaution note</p>
            {assessment.evidence ? (
              <p className="mt-0.5 text-ink-primary">{assessment.evidence}</p>
            ) : null}
            <p className="mt-1 text-[12px] text-ink-secondary">
              Still confirm preparation practices with staff before ordering.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="status-unknown-pattern rounded-[6px] border border-dashed border-unknown-border px-3 py-2 text-[13px] leading-[18px] text-unknown-text">
      {CROSS_CONTACT_UNAVAILABLE_TEXT}
    </div>
  );
}
