"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { MenuItem, RestaurantHalalAssessment } from "@/types";
import { SOURCE_COMPLETENESS_LABELS } from "@/types";
import {
  HALAL_RISK_FACTOR_LABELS,
  SOURCE_SCOPE_LABELS,
  SOURCE_TYPE_LABELS,
  getAllergenLabel,
} from "@/lib/utils/format";
import { evaluateDishSafety } from "@/lib/safety";
import { usePreferences } from "@/components/common/PreferencesContext";
import { AllergenStatusBadge } from "@/components/allergens/AllergenStatusBadge";
import { CrossContactRow } from "@/components/allergens/CrossContactRow";
import { DishHalalBadge } from "@/components/halal/HalalStatusBadge";

const DEFAULT_RESTAURANT_HALAL: RestaurantHalalAssessment = {
  status: "unknown",
  evidence: null,
  evidenceType: "unknown",
  claim: null,
};

/**
 * Expandable dish row powered by the deterministic `evaluateDishSafety()` engine.
 * Keeps Allergens and Halal strictly separate, with detached illustrative photos.
 */
export function DishListRow({
  item,
  restaurantHalal = DEFAULT_RESTAURANT_HALAL,
}: {
  item: MenuItem;
  restaurantHalal?: RestaurantHalalAssessment;
}) {
  const [expanded, setExpanded] = useState(false);
  const { allergenProfile, halalPreferences } = usePreferences();

  const panelId = `dish-details-${item.id}`;
  const evaluation = evaluateDishSafety(
    item,
    restaurantHalal,
    allergenProfile,
    halalPreferences,
  );

  const selectedMatches = [
    ...evaluation.allergen.containsMatches,
    ...evaluation.allergen.mayContainMatches,
    ...evaluation.allergen.unknownMatches,
    ...evaluation.allergen.notDeclaredMatches,
  ];

  const hasSelectedAllergens = allergenProfile.selectedAllergens.length > 0;
  const summaryAllergens = hasSelectedAllergens
    ? selectedMatches
    : item.allergens.slice(0, 3);
  const hiddenCount = hasSelectedAllergens
    ? 0
    : Math.max(0, item.allergens.length - summaryAllergens.length);

  return (
    <li className="py-4">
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
        <div className="mt-3 flex flex-col gap-1.5">
          <span className="text-[12px] leading-4 font-medium text-ink-secondary">
            {hasSelectedAllergens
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
        <div className="mt-3 flex flex-col gap-1.5">
          <span className="text-[12px] leading-4 font-medium text-ink-secondary">
            Halal
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <DishHalalBadge
              status={item.halal.status}
              evidenceType={item.halal.evidenceType}
            />
            {evaluation.halal.matchesUserCriteria === "concern_or_conflict" &&
            evaluation.halal.reasons[0] ? (
              <span className="min-w-0 break-words text-[12px] leading-4 text-caution-text">
                {evaluation.halal.reasons[0]}
              </span>
            ) : item.halal.riskFactors.length > 0 ? (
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
          className="mt-3.5 space-y-3.5 border-t border-border pt-3.5 text-[13px] leading-[18px]"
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
            {evaluation.halal.reasons.length > 0 && halalPreferences.enabled ? (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-ink-secondary">
                {evaluation.halal.reasons.map((reason, idx) => (
                  <li key={`${item.id}-halal-reason-${idx}`}>{reason}</li>
                ))}
              </ul>
            ) : item.halal.riskFactors.length > 0 ? (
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
                {item.halal.claim.sourceLabel} ({SOURCE_SCOPE_LABELS[item.halal.claim.scope]},{" "}
                {SOURCE_TYPE_LABELS[item.halal.claim.sourceType]}
                {item.halal.claim.certifyingBody
                  ? `, ${item.halal.claim.certifyingBody}`
                  : ""}
                {item.halal.claim.dateChecked ? (
                  <>
                    {", "}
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
            <blockquote className="border-l-2 border-border-strong pl-3 text-[12px] leading-4 text-ink-secondary">
              <span className="block font-medium text-ink-primary">
                Source excerpt
              </span>
              <span className="mt-0.5 block break-words">
                “{item.rawSourceText}”
              </span>
            </blockquote>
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
