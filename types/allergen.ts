/**
 * Allergen model for AllergenScan.
 *
 * Covers all 14 UK/EU major allergens and enforces the exact four-status model
 * paired with a separate `source_completeness` field and separate cross-contact
 * assessment. `not_declared` NEVER means an allergen is absent or safe.
 */

export const ALLERGEN_IDS = [
  "cereals_containing_gluten",
  "crustaceans",
  "eggs",
  "fish",
  "peanuts",
  "soybeans",
  "milk",
  "nuts",
  "celery",
  "mustard",
  "sesame",
  "sulphur_dioxide_sulphites",
  "lupin",
  "molluscs",
] as const;

export type AllergenId = (typeof ALLERGEN_IDS)[number];

export interface AllergenDefinition {
  readonly id: AllergenId;
  readonly label: string;
  readonly examples: string;
}

export const UK_EU_ALLERGENS: readonly AllergenDefinition[] = [
  {
    id: "cereals_containing_gluten",
    label: "Cereals containing gluten",
    examples: "Wheat (including spelt, Khorasan), rye, barley, oats",
  },
  {
    id: "crustaceans",
    label: "Crustaceans",
    examples: "Prawns, crabs, lobster, crayfish",
  },
  {
    id: "eggs",
    label: "Eggs",
    examples: "Whole eggs, mayonnaise, egg wash, baked goods",
  },
  {
    id: "fish",
    label: "Fish",
    examples: "White fish, oily fish, fish sauce, anchovies",
  },
  {
    id: "peanuts",
    label: "Peanuts",
    examples: "Peanuts, peanut butter, groundnut oil",
  },
  {
    id: "soybeans",
    label: "Soybeans",
    examples: "Soya sauce, tofu, miso, edamame, soya lecithin",
  },
  {
    id: "milk",
    label: "Milk",
    examples: "Cow's milk, butter, cream, cheese, yoghurt, whey",
  },
  {
    id: "nuts",
    label: "Nuts (tree nuts)",
    examples: "Almonds, hazelnuts, walnuts, cashews, pecans, pistachios, macadamias, Brazil nuts",
  },
  {
    id: "celery",
    label: "Celery",
    examples: "Celery stalks, leaves, seeds, celeriac, some stocks",
  },
  {
    id: "mustard",
    label: "Mustard",
    examples: "Mustard seeds, powder, liquid mustard, some dressings",
  },
  {
    id: "sesame",
    label: "Sesame",
    examples: "Sesame seeds, tahini, sesame oil, seeded bread",
  },
  {
    id: "sulphur_dioxide_sulphites",
    label: "Sulphur dioxide and sulphites",
    examples: "Dried fruit, wine, vinegar, certain preservatives (>10 mg/kg or mg/L)",
  },
  {
    id: "lupin",
    label: "Lupin",
    examples: "Lupin flour and seeds, sometimes in pastries or pasta",
  },
  {
    id: "molluscs",
    label: "Molluscs",
    examples: "Mussels, oysters, squid, octopus, scallops, snails",
  },
] as const;

/**
 * Exact four allergen statuses. Never add a fifth status (e.g. "safe" or "free_from").
 * Source completeness is tracked separately via `SourceCompleteness`.
 */
export const ALLERGEN_STATUSES = [
  "contains",
  "may_contain",
  "not_declared",
  "unknown",
] as const;

export type AllergenStatus = (typeof ALLERGEN_STATUSES)[number];

/**
 * Describes how complete the underlying menu source is.
 * Always displayed alongside `not_declared` statuses so users can distinguish
 * "not declared (full official allergen chart)" from "not declared (menu description only)".
 */
export const SOURCE_COMPLETENESS_LEVELS = [
  "full_allergen_matrix",
  "ingredient_list",
  "description_only",
  "none",
] as const;

export type SourceCompleteness = (typeof SOURCE_COMPLETENESS_LEVELS)[number];

export const SOURCE_COMPLETENESS_LABELS: Readonly<Record<SourceCompleteness, string>> = {
  full_allergen_matrix: "full official allergen chart",
  ingredient_list: "ingredient list",
  description_only: "menu description only",
  none: "no usable menu source",
};

export const EVIDENCE_TYPES = ["explicit", "inferred", "unknown"] as const;

export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

/**
 * Cross-contact is tracked separately from declared ingredients.
 * Never assume shared fryers, surfaces, utensils, or separate prep areas.
 */
export const CROSS_CONTACT_STATUSES = [
  "explicit_risk",
  "explicit_precaution",
  "unavailable",
] as const;

export type CrossContactStatus = (typeof CROSS_CONTACT_STATUSES)[number];

export interface CrossContactAssessment {
  readonly status: CrossContactStatus;
  /** Exact quoted or attributed statement from the source; null when unavailable. */
  readonly evidence: string | null;
  readonly evidenceType: EvidenceType;
  readonly affectedAllergens: readonly AllergenId[];
}

export interface DishAllergenAssessment {
  readonly allergen: AllergenId;
  readonly status: AllergenStatus;
  /** Supporting quote or explanation preserving source text where available. */
  readonly evidence: string | null;
  readonly evidenceType: EvidenceType;
  readonly sourceCompleteness: SourceCompleteness;
  /** True when deterministic safety rules downgraded or capped an AI output. */
  readonly cappedBySafetyLayer?: boolean;
  readonly safetyNote?: string;
}

export interface UserAllergenProfile {
  readonly selectedAllergens: readonly AllergenId[];
  /** ISO-8601 timestamp of last local edit. */
  readonly updatedAt: string;
}
