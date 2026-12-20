import {
  SOURCE_COMPLETENESS_LABELS,
  type AllergenDishEvaluation,
  type DishAllergenAssessment,
  type DishHalalAssessment,
  type DishSafetyEvaluation,
  type HalalDishEvaluation,
  type HalalPreferences,
  type HalalRiskFactor,
  type MenuItem,
  type RestaurantHalalAssessment,
  type SourceConflict,
  type UserAllergenProfile,
} from "@/types";
import { getAllergenLabel } from "@/lib/utils/format";

/**
 * Deterministic dish safety evaluator.
 *
 * Strictly separates Allergen evaluation from Halal evaluation.
 * Never merges them into a single suitability score or "safe" verdict.
 */

export function evaluateDishForAllergens(
  item: MenuItem,
  profile: UserAllergenProfile,
): AllergenDishEvaluation {
  const selected = profile.selectedAllergens;

  const containsMatches: DishAllergenAssessment[] = [];
  const mayContainMatches: DishAllergenAssessment[] = [];
  const notDeclaredMatches: DishAllergenAssessment[] = [];
  const unknownMatches: DishAllergenAssessment[] = [];

  for (const allergenId of selected) {
    const existing = item.allergens.find((a) => a.allergen === allergenId);
    const resolved: DishAllergenAssessment = existing ?? {
      allergen: allergenId,
      // Missing allergen in a full chart/ingredient list is `not_declared` (never absent!);
      // in description_only or none, it is `unknown`.
      status:
        item.sourceCompleteness === "full_allergen_matrix" ||
        item.sourceCompleteness === "ingredient_list"
          ? "not_declared"
          : "unknown",
      evidence:
        item.sourceCompleteness === "full_allergen_matrix" ||
        item.sourceCompleteness === "ingredient_list"
          ? `Not declared in ${SOURCE_COMPLETENESS_LABELS[item.sourceCompleteness]} (does not prove absence).`
          : "Insufficient source information to classify this allergen.",
      evidenceType: "unknown",
      sourceCompleteness: item.sourceCompleteness,
    };

    switch (resolved.status) {
      case "contains":
        containsMatches.push(resolved);
        break;
      case "may_contain":
        mayContainMatches.push(resolved);
        break;
      case "not_declared":
        notDeclaredMatches.push(resolved);
        break;
      case "unknown":
        unknownMatches.push(resolved);
        break;
    }
  }

  let summaryLabel: string;
  if (selected.length === 0) {
    summaryLabel = `No personal allergens selected (${SOURCE_COMPLETENESS_LABELS[item.sourceCompleteness]})`;
  } else if (containsMatches.length > 0) {
    summaryLabel = `Contains ${containsMatches.map((m) => getAllergenLabel(m.allergen)).join(", ")}`;
  } else if (mayContainMatches.length > 0) {
    summaryLabel = `May contain ${mayContainMatches.map((m) => getAllergenLabel(m.allergen)).join(", ")}`;
  } else if (unknownMatches.length > 0) {
    summaryLabel = `Unknown for ${unknownMatches.map((m) => getAllergenLabel(m.allergen)).join(", ")}`;
  } else {
    summaryLabel = `Not declared (${SOURCE_COMPLETENESS_LABELS[item.sourceCompleteness]}) — confirm with staff`;
  }

  return {
    selectedAllergensChecked: selected,
    containsMatches,
    mayContainMatches,
    notDeclaredMatches,
    unknownMatches,
    crossContact: item.crossContact,
    sourceCompleteness: item.sourceCompleteness,
    summaryLabel,
    requiresStaffConfirmation: true,
  };
}

export function evaluateDishForHalal(
  dishHalal: DishHalalAssessment,
  restaurantHalal: RestaurantHalalAssessment,
  preferences: HalalPreferences,
): HalalDishEvaluation {
  if (!preferences.enabled) {
    return {
      status: dishHalal.status,
      triggeredRiskFactors: dishHalal.riskFactors,
      matchesUserCriteria: "not_evaluated",
      reasons: dishHalal.evidence ? [dishHalal.evidence] : [],
      uncertaintyNote:
        dishHalal.claim?.remainingUncertainty ??
        "Halal preference filtering is off. Enable in Settings to evaluate against your criteria.",
      requiresStaffConfirmation: true,
    };
  }

  const triggeredRiskFactors: HalalRiskFactor[] = [];
  const reasons: string[] = [];

  for (const factor of dishHalal.riskFactors) {
    if (
      factor === "pork_or_pork_derived" &&
      preferences.excludePorkOrPorkDerived
    ) {
      triggeredRiskFactors.push(factor);
      reasons.push("Flagged: pork or pork-derived ingredient.");
    } else if (
      factor === "alcohol_or_alcohol_derived" &&
      preferences.excludeAlcoholOrAlcoholContaining
    ) {
      triggeredRiskFactors.push(factor);
      reasons.push("Flagged: alcohol or alcohol-containing ingredient.");
    } else if (
      factor === "gelatin_unverified_or_non_halal" &&
      preferences.flagGelatin
    ) {
      triggeredRiskFactors.push(factor);
      reasons.push("Flagged: gelatin with unverified or non-halal origin.");
    } else if (
      factor === "animal_derived_fat_or_enzyme" &&
      preferences.flagAnimalDerivedFatsAndIngredients
    ) {
      triggeredRiskFactors.push(factor);
      reasons.push("Flagged: animal-derived fat, rennet, or enzyme.");
    } else if (
      factor === "unverified_meat_source" ||
      factor === "cross_contact_with_non_halal" ||
      factor === "other"
    ) {
      triggeredRiskFactors.push(factor);
    }
  }

  // Direct dish-level conflicts
  if (dishHalal.status === "not_halal" || dishHalal.status === "potential_concern") {
    if (dishHalal.evidence) {
      reasons.unshift(dishHalal.evidence);
    }
    return {
      status: dishHalal.status,
      triggeredRiskFactors,
      matchesUserCriteria: "concern_or_conflict",
      reasons,
      uncertaintyNote:
        dishHalal.claim?.remainingUncertainty ??
        "Potential or confirmed halal conflict. Confirm with restaurant staff.",
      requiresStaffConfirmation: true,
    };
  }

  // Restaurant-level preference check: prefer fully halal restaurants
  if (
    preferences.preferFullyHalalRestaurants &&
    restaurantHalal.status !== "fully_halal_verified"
  ) {
    reasons.push(
      `Venue is not verified as fully halal (current status: ${restaurantHalal.status}).`,
    );
    return {
      status: dishHalal.status,
      triggeredRiskFactors,
      matchesUserCriteria:
        restaurantHalal.status === "unknown"
          ? "insufficient_evidence"
          : "concern_or_conflict",
      reasons,
      uncertaintyNote:
        restaurantHalal.claim?.remainingUncertainty ??
        "Venue-level full halal verification is not available.",
      requiresStaffConfirmation: true,
    };
  }

  // Unknown dish status always yields insufficient_evidence
  if (dishHalal.status === "unknown") {
    return {
      status: "unknown",
      triggeredRiskFactors,
      matchesUserCriteria: "insufficient_evidence",
      reasons:
        reasons.length > 0
          ? reasons
          : [dishHalal.evidence ?? "Insufficient halal evidence for this dish."],
      uncertaintyNote:
        dishHalal.claim?.remainingUncertainty ??
        "Origin, certification, or preparation could not be verified.",
      requiresStaffConfirmation: true,
    };
  }

  // Require recognised formal certification check
  const hasFormalCert =
    dishHalal.status === "halal_verified" &&
    dishHalal.claim?.verificationLevel === "formal_certification" &&
    Boolean(dishHalal.claim.certifyingBody);

  if (preferences.requireRecognisedCertification && !hasFormalCert) {
    reasons.push(
      "Your settings require recognised formal halal certification, which is not confirmed for this dish.",
    );
    return {
      status: dishHalal.status,
      triggeredRiskFactors,
      matchesUserCriteria: "concern_or_conflict",
      reasons,
      uncertaintyNote:
        dishHalal.claim?.remainingUncertainty ??
        "No formal certifying body is confirmed for this branch/dish.",
      requiresStaffConfirmation: true,
    };
  }

  // Halal ingredients without formal certification check
  if (
    dishHalal.status === "halal_ingredients_confirmed" &&
    !preferences.acceptHalalIngredientsWithoutCertification &&
    !hasFormalCert
  ) {
    reasons.push(
      "Confirmed by ingredients only without formal certification, which is disabled in your settings.",
    );
    return {
      status: dishHalal.status,
      triggeredRiskFactors,
      matchesUserCriteria: "concern_or_conflict",
      reasons,
      uncertaintyNote:
        dishHalal.claim?.remainingUncertainty ??
        "Confirm formal certification with restaurant staff.",
      requiresStaffConfirmation: true,
    };
  }

  // Halal meat confirmation only check
  if (
    restaurantHalal.status === "halal_meat_confirmed" &&
    !preferences.acceptHalalMeatConfirmation &&
    !hasFormalCert
  ) {
    reasons.push(
      "Restaurant only confirms halal meat without full certification, which is disabled in your settings.",
    );
    return {
      status: dishHalal.status,
      triggeredRiskFactors,
      matchesUserCriteria: "concern_or_conflict",
      reasons,
      uncertaintyNote:
        restaurantHalal.claim?.remainingUncertainty ??
        "Confirm non-meat ingredients and preparation with staff.",
      requiresStaffConfirmation: true,
    };
  }

  if (triggeredRiskFactors.length > 0) {
    return {
      status: dishHalal.status,
      triggeredRiskFactors,
      matchesUserCriteria: "concern_or_conflict",
      reasons,
      uncertaintyNote:
        dishHalal.claim?.remainingUncertainty ??
        "One or more ingredient risk factors were flagged. Confirm with staff.",
      requiresStaffConfirmation: true,
    };
  }

  return {
    status: dishHalal.status,
    triggeredRiskFactors: [],
    matchesUserCriteria: "evidence_supports_criteria",
    reasons: dishHalal.evidence ? [dishHalal.evidence] : [],
    uncertaintyNote:
      dishHalal.claim?.remainingUncertainty ??
      "Confirm current branch certification and preparation with restaurant staff.",
    requiresStaffConfirmation: true,
  };
}

/**
 * Evaluates a dish independently for allergens and halal.
 * Intentionally produces NO merged suitability score.
 */
export function evaluateDishSafety(
  item: MenuItem,
  restaurantHalal: RestaurantHalalAssessment,
  allergenProfile: UserAllergenProfile,
  halalPreferences: HalalPreferences,
  conflicts: readonly SourceConflict[] = [],
): DishSafetyEvaluation {
  return {
    menuItemId: item.id,
    allergen: evaluateDishForAllergens(item, allergenProfile),
    halal: evaluateDishForHalal(item.halal, restaurantHalal, halalPreferences),
    conflicts,
  };
}
