import type {
  AllergenId,
  AllergenStatus,
  CrossContactAssessment,
  DishAllergenAssessment,
  EvidenceType,
  SourceCompleteness,
} from "./allergen";
import type { DishHalalAssessment, DishHalalStatus, HalalRiskFactor } from "./halal";
import type { DishPhoto, SourceScope, SourceType } from "./restaurant";

/**
 * Menu input, raw AI extraction payload (untrusted until validated via Zod +
 * deterministic safety layer), and normalised menu item types.
 */

export const MENU_INPUT_METHODS = ["url", "pdf", "image", "camera"] as const;

export type MenuInputMethod = (typeof MENU_INPUT_METHODS)[number];

export interface MenuSourceInfo {
  readonly inputMethod: MenuInputMethod;
  readonly sourceType: SourceType;
  readonly scope: SourceScope;
  readonly sourceLabel: string;
  readonly sourceUrl: string | null;
  readonly countryCode: string | null;
  readonly accessedAt: string;
  readonly sourceCompleteness: SourceCompleteness;
}

/**
 * Untrusted raw shapes returned by Gemini structured extraction before Zod
 * validation and deterministic safety enforcement.
 */
export interface RawExtractedAllergen {
  readonly allergen?: AllergenId | string | null;
  readonly status?: AllergenStatus | string | null;
  readonly evidence?: string | null;
  readonly evidence_type?: EvidenceType | string | null;
}

export interface RawExtractedHalal {
  readonly status?: DishHalalStatus | string | null;
  readonly evidence?: string | null;
  readonly evidence_type?: EvidenceType | string | null;
  readonly risk_factors?: readonly (HalalRiskFactor | string)[] | null;
  readonly certifying_body?: string | null;
  readonly verification_level?: string | null;
  readonly verified_scope_description?: string | null;
  readonly remaining_uncertainty?: string | null;
}

export interface RawExtractedCrossContact {
  readonly status?: string | null;
  readonly evidence?: string | null;
  readonly evidence_type?: EvidenceType | string | null;
  readonly affected_allergens?: readonly (AllergenId | string)[] | null;
}

export interface RawExtractedMenuItem {
  readonly name?: string | null;
  readonly section?: string | null;
  readonly description?: string | null;
  readonly ingredients?: readonly string[] | null;
  readonly raw_source_text?: string | null;
  readonly allergens?: readonly RawExtractedAllergen[] | null;
  readonly cross_contact?: RawExtractedCrossContact | null;
  readonly halal?: RawExtractedHalal | null;
}

export interface RawMenuExtractionPayload {
  readonly restaurant?: {
    readonly name?: string | null;
    readonly branch?: string | null;
    readonly source_type?: SourceType | string | null;
    readonly country_code?: string | null;
  } | null;
  readonly source_completeness?: SourceCompleteness | string | null;
  readonly restaurant_halal?: {
    readonly status?: string | null;
    readonly evidence?: string | null;
    readonly evidence_type?: string | null;
    readonly certifying_body?: string | null;
    readonly verification_level?: string | null;
    readonly remaining_uncertainty?: string | null;
  } | null;
  readonly menu_items?: readonly RawExtractedMenuItem[] | null;
  readonly extraction_warnings?: readonly string[] | null;
}

/**
 * Normalised menu item after deterministic safety validation.
 */
export interface MenuItem {
  readonly id: string;
  readonly name: string;
  readonly section: string | null;
  readonly description: string | null;
  readonly declaredIngredients: readonly string[];
  readonly rawSourceText: string | null;
  readonly sourceCompleteness: SourceCompleteness;
  readonly allergens: readonly DishAllergenAssessment[];
  readonly crossContact: CrossContactAssessment;
  readonly halal: DishHalalAssessment;
  /** Optional illustrative photo; never used as evidence of any status. */
  readonly photo: DishPhoto | null;
}
