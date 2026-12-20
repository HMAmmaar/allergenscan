"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { DishAllergenAssessment, MenuItem } from "@/types";
import { SOURCE_COMPLETENESS_LABELS } from "@/types";
import {
  HALAL_RISK_FACTOR_LABELS,
  SOURCE_SCOPE_LABELS,
  SOURCE_TYPE_LABELS,
  getAllergenLabel,
} from "@/lib/utils/format";
import { usePreferences } from "@/components/common/PreferencesContext";
import { AllergenStatusBadge } from "@/components/allergens/AllergenStatusBadge";
import { CrossContactRow } from "@/components/allergens/CrossContactRow";
import { DishHalalBadge } from "@/components/halal/HalalStatusBadge";

/**
 * Expandable dish row keeping Allergens and Halal strictly separate.
 * Dish photos (when present) live in a detached footer block labelled as
 * illustrative only, ensuring equal status prominence with or without a photo.
 */
export function DishListRow({ item }: { item: MenuItem }) {
  const [expanded, setExpanded] = useState(false);
  const { selectedAllergens } = usePreferences();

  const panelId = `dish-details-${item.id}`;

  const matchedUserAllergens: DishAllergenAssessment[] =
    selectedAllergens.length > 0
      ? selectedAllergens.map((allergenId) => {
          const existing = item.allergens.find((a) => a.allergen === allergenId);
          if (existing) {
            return existing;
          }
          // Missing entry in full chart = not_declared; otherwise unknown.
          const fallbackStatus =
            item.sourceCompleteness === "full_allergen_matrix" ||
            item.sourceCompleteness === "ingredient_list"
              ? "not_declared"
              : "unknown";
          return {
            allergen: allergenId,
            status: fallbackStatus,
            evidence:
              fallbackStatus === "not_declared"
                ? "Not listed in this source (does not prove absence)."
                : "Insufficient source information to classify this allergen.",
            evidenceType: "unknown",
            sourceCompleteness: item.sourceCompleteness,
          };
        })
      : [];

  const summaryAllergens =
    selectedAllergens.length > 0 ? matchedUserAllergens : item.allergens.slice(0, 3);
  const hiddenCount =
    selectedAllergens.length > 0
      ? 0
      : Math.max(0, item.allergens.length - summaryAllergens.length);

  return (
    <li className="px-4 py-3.5">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full text-left focus-visible:rounded-[4px]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] leading-[21px] font-medium text-ink-primary break-words">
              {item.name}
            </h3>
            {item.description ? (
              <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary break-words">
                {item.description}
              </p>
            ) : null}
          </div>
          <span
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] text-ink-secondary"
            aria-hidden="true"
          >
            {expanded ? (
              <ChevronUp className="size-4" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="size-4" strokeWidth={1.75} />
            )}
          </span>
        </div>

        {/* Strictly separate row 1: Allergens */}
        <div className="mt-2.5 flex flex-col gap-1.5">
          <span className="text-[12px] leading-4 font-medium text-ink-secondary">
            {selectedAllergens.length > 0
              ? "Allergens (your selections)"
              : `Allergens (${SOURCE_COMPLETENESS_LABELS[item.sourceCompleteness]})`}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {summaryAllergens.length > 0 ? (
              summaryAllergens.map((entry) => (
                <AllergenStatusBadge
                  key={`${item.id}-${entry.allergen}`}
                  allergenName={getAllergenLabel(entry.allergen)}
                  status={entry.status}
                  sourceCompleteness={entry.sourceCompleteness}
                  evidenceType={entry.evidenceType}
                  showCompleteness={entry.status === "not_declared"}
                />
              ))
            ) : (
              <AllergenStatusBadge
                status="unknown"
                sourceCompleteness={item.sourceCompleteness}
              />
            )}
            {hiddenCount > 0 ? (
              <span className="inline-flex items-center px-1 py-0.5 text-[12px] text-ink-secondary">
                +{hiddenCount} more
              </span>
            ) : null}
          </div>
        </div>

        {/* Strictly separate row 2: Halal (zero green, never merged with allergens) */}
        <div className="mt-2.5 flex flex-col gap-1.5">
          <span className="text-[12px] leading-4 font-medium text-ink-secondary">
            Halal
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <DishHalalBadge
              status={item.halal.status}
              evidenceType={item.halal.evidenceType}
            />
            {item.halal.riskFactors.length > 0 ? (
              <span className="min-w-0 break-words text-[12px] leading-4 text-ink-secondary">
                {HALAL_RISK_FACTOR_LABELS[item.halal.riskFactors[0]!]}
              </span>
            ) : null}
          </div>
        </div>
      </button>

      {/* Detached illustrative photo block: never beside or wrapping status badges */}
      {item.photo ? (
        <figure className="mt-3 overflow-hidden rounded-[6px] border border-border bg-surface-subtle">
          <Image
            src={item.photo.url}
            alt={item.photo.alt}
            width={640}
            height={360}
            unoptimized
            className="h-auto w-full object-cover"
          />
          <figcaption className="border-t border-border px-2.5 py-1.5 text-[11px] leading-4 text-ink-secondary">
            {item.photo.sourceLabel}
          </figcaption>
        </figure>
      ) : null}

      {/* Progressive disclosure: full evidence, cross-contact, and provenance */}
      {expanded ? (
        <div
          id={panelId}
          className="mt-3 space-y-3 border-t border-border pt-3 text-[13px] leading-[18px]"
        >
          {item.declaredIngredients.length > 0 ? (
            <div>
              <h4 className="text-[12px] leading-4 font-medium text-ink-secondary">
                Declared ingredients
              </h4>
              <p className="mt-1 text-ink-primary">
                {item.declaredIngredients.join(", ")}
              </p>
            </div>
          ) : null}

          <div>
            <h4 className="text-[12px] leading-4 font-medium text-ink-secondary">
              Allergen evidence breakdown
            </h4>
            <ul className="mt-1.5 divide-y divide-border border-t border-border">
              {item.allergens.map((entry) => (
                <li
                  key={`${item.id}-detail-${entry.allergen}`}
                  className="py-2 last:pb-0"
                >
                  <AllergenStatusBadge
                    allergenName={getAllergenLabel(entry.allergen)}
                    status={entry.status}
                    sourceCompleteness={entry.sourceCompleteness}
                    evidenceType={entry.evidenceType}
                  />
                  {entry.evidence ? (
                    <p className="mt-1 text-ink-primary">{entry.evidence}</p>
                  ) : null}
                  {entry.safetyNote ? (
                    <p className="mt-0.5 text-[12px] text-ink-secondary">
                      {entry.safetyNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-1.5 text-[12px] leading-4 font-medium text-ink-secondary">
              Cross-contact information
            </h4>
            <CrossContactRow assessment={item.crossContact} />
          </div>

          <div>
            <h4 className="text-[12px] leading-4 font-medium text-ink-secondary">
              Halal evidence &amp; uncertainty
            </h4>
            <p className="mt-1 text-ink-primary">
              {item.halal.evidence ??
                "No halal verification evidence is available for this dish."}
            </p>
            {item.halal.riskFactors.length > 0 ? (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-ink-secondary">
                {item.halal.riskFactors.map((factor) => (
                  <li key={`${item.id}-risk-${factor}`}>
                    {HALAL_RISK_FACTOR_LABELS[factor]}
                  </li>
                ))}
              </ul>
            ) : null}
            {item.halal.claim ? (
              <p className="mt-1.5 text-[12px] text-ink-secondary">
                {item.halal.claim.sourceLabel} ({SOURCE_SCOPE_LABELS[item.halal.claim.scope]} ·{" "}
                {SOURCE_TYPE_LABELS[item.halal.claim.sourceType]}
                {item.halal.claim.certifyingBody
                  ? ` · ${item.halal.claim.certifyingBody}`
                  : ""}
                {item.halal.claim.dateChecked ? (
                  <>
                    {" · "}
                    <span className="font-mono text-[11px] tabular-nums">
                      {item.halal.claim.dateChecked}
                    </span>
                  </>
                ) : null}
                ) — {item.halal.claim.remainingUncertainty}
              </p>
            ) : null}
          </div>

          {item.rawSourceText ? (
            <div className="rounded-[6px] border border-border bg-surface-subtle px-3 py-2">
              <p className="text-[12px] font-medium text-ink-secondary">
                Source excerpt
              </p>
              <p className="mt-0.5 text-[12px] leading-4 text-ink-primary break-words">
                “{item.rawSourceText}”
              </p>
            </div>
          ) : null}

          <p className="text-[12px] leading-4 text-ink-secondary">
            Confirm allergens, cross-contact precautions, and halal status with
            restaurant staff before ordering.
          </p>
        </div>
      ) : null}
    </li>
  );
}
