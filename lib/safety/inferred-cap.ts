import type {
  AllergenStatus,
  DishAllergenAssessment,
  DishHalalAssessment,
  DishHalalStatus,
  EvidenceType,
  RestaurantHalalAssessment,
  RestaurantHalalStatus,
} from "@/types";

/**
 * Deterministic hard inferred-evidence cap (AGENTS.md §8).
 *
 * RULE: `evidenceType === "inferred"` can NEVER produce:
 * - `halal_verified` or `halal_ingredients_confirmed` (dish level)
 * - `fully_halal_verified`, `partially_halal`, or `halal_meat_confirmed` (restaurant level)
 * - any positive-looking allergen state (`not_declared` claiming absence)
 *
 * Inferred evidence may ONLY raise concerns (`contains`, `may_contain`,
 * `potential_concern`, `not_halal` — labelled as inferred) or downgrade to `unknown`.
 */

const POSITIVE_DISH_HALAL_STATUSES: ReadonlySet<DishHalalStatus> = new Set([
  "halal_verified",
  "halal_ingredients_confirmed",
]);

const POSITIVE_RESTAURANT_HALAL_STATUSES: ReadonlySet<RestaurantHalalStatus> = new Set([
  "fully_halal_verified",
  "partially_halal",
  "halal_meat_confirmed",
]);

export function enforceAllergenInferredCap(
  assessment: DishAllergenAssessment,
): DishAllergenAssessment {
  if (assessment.evidenceType !== "inferred") {
    // Missing/unknown evidence also cannot assert explicit absence if status was invalid
    return assessment;
  }

  // Inferred evidence cannot assert `not_declared` (which could be misread as safe/absent)
  if (assessment.status === "not_declared") {
    return {
      ...assessment,
      status: "unknown",
      cappedBySafetyLayer: true,
      safetyNote:
        assessment.safetyNote ??
        "Downgraded to unknown: inferred evidence cannot confirm an allergen is not declared.",
    };
  }

  // Inferred `contains` or `may_contain` is permitted strictly as a warning, flagged as capped/inferred
  const allowedInferred: readonly AllergenStatus[] = ["contains", "may_contain", "unknown"];
  if (!allowedInferred.includes(assessment.status)) {
    return {
      ...assessment,
      status: "unknown",
      cappedBySafetyLayer: true,
      safetyNote: "Downgraded to unknown by deterministic safety layer.",
    };
  }

  return {
    ...assessment,
    cappedBySafetyLayer: true,
    safetyNote:
      assessment.safetyNote ??
      "Inferred from menu wording — confirm with restaurant staff.",
  };
}

export function enforceDishHalalInferredCap(
  assessment: DishHalalAssessment,
): DishHalalAssessment {
  const isInferredOrUnverified =
    assessment.evidenceType === "inferred" ||
    assessment.evidenceType === "unknown" ||
    assessment.claim?.verificationLevel === "inferred";

  if (
    isInferredOrUnverified &&
    POSITIVE_DISH_HALAL_STATUSES.has(assessment.status)
  ) {
    return {
      ...assessment,
      status: "unknown",
      claim: assessment.claim
        ? {
            ...assessment.claim,
            verificationLevel:
              assessment.evidenceType === "inferred" ? "inferred" : "unknown",
            remainingUncertainty:
              "Inferred or unverified evidence cannot confirm halal status. Confirm with staff.",
          }
        : null,
      cappedBySafetyLayer: true,
      safetyNote:
        "Downgraded to unknown: inferred or unverified evidence can never produce a positive halal status.",
    };
  }

  // Formal halal_verified requires an explicit claim (not null and not inferred)
  if (
    assessment.status === "halal_verified" &&
    (!assessment.claim ||
      assessment.claim.verificationLevel !== "formal_certification" ||
      !assessment.claim.certifyingBody)
  ) {
    // If there is an explicit restaurant statement / ingredient proof without formal cert,
    // downgrade to halal_ingredients_confirmed only when explicit; otherwise unknown.
    const downgradedStatus: DishHalalStatus =
      assessment.evidenceType === "explicit" &&
      assessment.claim &&
      (assessment.claim.verificationLevel === "restaurant_statement" ||
        assessment.claim.verificationLevel === "ingredient_only")
        ? "halal_ingredients_confirmed"
        : "unknown";

    return {
      ...assessment,
      status: downgradedStatus,
      cappedBySafetyLayer: true,
      safetyNote:
        "Downgraded from halal_verified: formal certification requires an explicit certifying body and provenance record.",
    };
  }

  if (assessment.evidenceType === "inferred") {
    return {
      ...assessment,
      cappedBySafetyLayer: true,
      safetyNote:
        assessment.safetyNote ??
        "Inferred halal concern — confirm ingredient origin and preparation with staff.",
    };
  }

  return assessment;
}

export function enforceRestaurantHalalInferredCap(
  assessment: RestaurantHalalAssessment,
): RestaurantHalalAssessment {
  const isInferredOrUnverified: boolean =
    assessment.evidenceType === "inferred" ||
    assessment.evidenceType === "unknown" ||
    assessment.claim?.verificationLevel === "inferred";

  if (
    isInferredOrUnverified &&
    POSITIVE_RESTAURANT_HALAL_STATUSES.has(assessment.status)
  ) {
    return {
      ...assessment,
      status: "unknown",
      cappedBySafetyLayer: true,
      safetyNote:
        "Downgraded to unknown: inferred evidence cannot confirm restaurant halal status.",
    };
  }

  // `fully_halal_verified` requires explicit formal certification or explicit full-kitchen official evidence — never meat-only
  if (
    assessment.status === "fully_halal_verified" &&
    (!assessment.claim ||
      assessment.claim.verificationLevel === "ingredient_only" ||
      assessment.claim.verificationLevel === "unknown")
  ) {
    return {
      ...assessment,
      status: "unknown",
      cappedBySafetyLayer: true,
      safetyNote:
        "Downgraded from fully_halal_verified: insufficient branch verification evidence.",
    };
  }

  return assessment;
}

export function normalizeEvidenceType(raw: unknown): EvidenceType {
  if (raw === "explicit" || raw === "inferred" || raw === "unknown") {
    return raw;
  }
  return "unknown";
}
