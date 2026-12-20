import type { EvidenceType } from "./allergen";
import type { SourceScope, SourceType } from "./restaurant";

/**
 * Halal model for AllergenScan.
 *
 * Strictly separate from allergen assessments. Never merge halal status and
 * allergen status into a single suitability score.
 */

export const RESTAURANT_HALAL_STATUSES = [
  "fully_halal_verified",
  "partially_halal",
  "halal_meat_confirmed",
  "not_halal",
  "unknown",
] as const;

export type RestaurantHalalStatus = (typeof RESTAURANT_HALAL_STATUSES)[number];

export const DISH_HALAL_STATUSES = [
  "halal_verified",
  "halal_ingredients_confirmed",
  "potential_concern",
  "not_halal",
  "unknown",
] as const;

export type DishHalalStatus = (typeof DISH_HALAL_STATUSES)[number];

export const HALAL_VERIFICATION_LEVELS = [
  "formal_certification",
  "restaurant_statement",
  "ingredient_only",
  "inferred",
  "unknown",
] as const;

export type HalalVerificationLevel = (typeof HALAL_VERIFICATION_LEVELS)[number];

export const HALAL_RISK_FACTORS = [
  "pork_or_pork_derived",
  "alcohol_or_alcohol_derived",
  "gelatin_unverified_or_non_halal",
  "animal_derived_fat_or_enzyme",
  "unverified_meat_source",
  "cross_contact_with_non_halal",
  "other",
] as const;

export type HalalRiskFactor = (typeof HALAL_RISK_FACTORS)[number];

/**
 * Mandatory provenance record attached to every halal claim.
 * Formal certification is explicitly separated from restaurant self-declaration.
 */
export interface HalalClaimRecord {
  /** What specifically was verified (e.g. "chicken supplier only", "whole branch kitchen"). */
  readonly verifiedScopeDescription: string;
  readonly sourceLabel: string;
  readonly sourceUrl: string | null;
  readonly sourceType: SourceType;
  /** Name of certifying body only when explicitly stated in formal certification evidence. */
  readonly certifyingBody: string | null;
  readonly restaurantOrBranchName: string | null;
  readonly scope: SourceScope;
  /** ISO date string (YYYY-MM-DD) or ISO-8601 timestamp when checked, if known. */
  readonly dateChecked: string | null;
  readonly verificationLevel: HalalVerificationLevel;
  readonly remainingUncertainty: string;
}

export interface RestaurantHalalAssessment {
  readonly status: RestaurantHalalStatus;
  readonly evidence: string | null;
  readonly evidenceType: EvidenceType;
  readonly claim: HalalClaimRecord | null;
  readonly cappedBySafetyLayer?: boolean;
  readonly safetyNote?: string;
}

export interface DishHalalAssessment {
  readonly status: DishHalalStatus;
  readonly evidence: string | null;
  readonly evidenceType: EvidenceType;
  readonly riskFactors: readonly HalalRiskFactor[];
  readonly claim: HalalClaimRecord | null;
  readonly cappedBySafetyLayer?: boolean;
  readonly safetyNote?: string;
}

/**
 * Granular user halal preferences — does not impose a single interpretation.
 * Every toggle must be explained in plain language in the Settings UI.
 */
export interface HalalPreferences {
  readonly enabled: boolean;
  readonly requireRecognisedCertification: boolean;
  readonly acceptHalalMeatConfirmation: boolean;
  readonly acceptHalalIngredientsWithoutCertification: boolean;
  readonly preferFullyHalalRestaurants: boolean;
  readonly excludePorkOrPorkDerived: boolean;
  readonly excludeAlcoholOrAlcoholContaining: boolean;
  readonly flagGelatin: boolean;
  readonly flagAnimalDerivedFatsAndIngredients: boolean;
  readonly updatedAt: string;
}

export const DEFAULT_HALAL_PREFERENCES: HalalPreferences = {
  enabled: false,
  requireRecognisedCertification: false,
  acceptHalalMeatConfirmation: true,
  acceptHalalIngredientsWithoutCertification: true,
  preferFullyHalalRestaurants: false,
  excludePorkOrPorkDerived: true,
  excludeAlcoholOrAlcoholContaining: true,
  flagGelatin: true,
  flagAnimalDerivedFatsAndIngredients: true,
  updatedAt: "",
};
