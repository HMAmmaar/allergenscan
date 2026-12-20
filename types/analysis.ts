import type {
  AllergenId,
  CrossContactAssessment,
  DishAllergenAssessment,
  SourceCompleteness,
  UserAllergenProfile,
} from "./allergen";
import type {
  DishHalalAssessment,
  HalalPreferences,
  HalalRiskFactor,
  RestaurantHalalAssessment,
} from "./halal";
import type { MenuItem, MenuSourceInfo } from "./menu";
import type { SourcePrecedenceTier, SourceScope, SourceType } from "./restaurant";

/**
 * Analysis result, source conflict, and separate allergen/halal preference
 * evaluation types, plus canonical safety copy constants.
 */

export const PERSISTENT_SAFETY_BANNER =
  "AI-assisted analysis can miss ingredients. Confirm allergens and halal status with restaurant staff." as const;

export const INCOMPLETE_MENU_NOTICE =
  "Ingredient information is incomplete. Confirm allergens with restaurant staff before ordering." as const;

export const CROSS_CONTACT_UNAVAILABLE_TEXT =
  "Cross-contact information unavailable." as const;

export interface ConflictClaim {
  readonly claim: string;
  readonly sourceLabel: string;
  readonly sourceUrl: string | null;
  readonly sourceType: SourceType;
  readonly scope: SourceScope;
  readonly precedenceTier: SourcePrecedenceTier;
  readonly checkedAt: string | null;
}

/**
 * Represents a contradiction between two sources. AllergenScan surfaces
 * conflicts explicitly and NEVER resolves them silently.
 */
export interface SourceConflict {
  readonly id: string;
  readonly domain: "allergen" | "halal" | "branch_menu";
  readonly subject: string;
  readonly summary: string;
  readonly claims: readonly [ConflictClaim, ConflictClaim, ...ConflictClaim[]];
}

export interface MenuAnalysisResult {
  readonly analysisId: string;
  readonly restaurantName: string | null;
  readonly branchLabel: string | null;
  readonly source: MenuSourceInfo;
  readonly restaurantHalal: RestaurantHalalAssessment;
  readonly items: readonly MenuItem[];
  readonly conflicts: readonly SourceConflict[];
  readonly warnings: readonly string[];
  readonly modelUsed: string | null;
  readonly analysedAt: string;
  /** True when the pipeline fell back to conservative defaults due to invalid/partial AI output. */
  readonly hadParsingFallback: boolean;
  readonly isSampleData?: boolean;
}

/**
 * Allergen evaluation strictly independent from halal evaluation.
 */
export interface AllergenDishEvaluation {
  readonly selectedAllergensChecked: readonly AllergenId[];
  readonly containsMatches: readonly DishAllergenAssessment[];
  readonly mayContainMatches: readonly DishAllergenAssessment[];
  readonly notDeclaredMatches: readonly DishAllergenAssessment[];
  readonly unknownMatches: readonly DishAllergenAssessment[];
  readonly crossContact: CrossContactAssessment;
  readonly sourceCompleteness: SourceCompleteness;
  readonly summaryLabel: string;
  readonly requiresStaffConfirmation: true;
}

/**
 * Halal evaluation strictly independent from allergen evaluation.
 */
export interface HalalDishEvaluation {
  readonly status: DishHalalAssessment["status"];
  readonly triggeredRiskFactors: readonly HalalRiskFactor[];
  readonly matchesUserCriteria: "evidence_supports_criteria" | "concern_or_conflict" | "insufficient_evidence" | "not_evaluated";
  readonly reasons: readonly string[];
  readonly uncertaintyNote: string;
  readonly requiresStaffConfirmation: true;
}

/**
 * Combined container keeping allergen and halal assessments strictly separate.
 * Intentionally has NO merged suitability score or overall pass/fail boolean.
 */
export interface DishSafetyEvaluation {
  readonly menuItemId: string;
  readonly allergen: AllergenDishEvaluation;
  readonly halal: HalalDishEvaluation;
  readonly conflicts: readonly SourceConflict[];
}

export interface LocalPreferencesState {
  readonly version: 1;
  readonly allergenProfile: UserAllergenProfile;
  readonly halalPreferences: HalalPreferences;
  /** Per Google Maps Platform ToS, only place_id values may be persisted long-term. */
  readonly savedPlaceIds: readonly string[];
}
