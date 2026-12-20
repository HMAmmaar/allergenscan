import type { AllergenId, HalalRiskFactor, SourceScope, SourceType } from "@/types";
import { UK_EU_ALLERGENS } from "@/types";

const ALLERGEN_LABEL_MAP = new Map<AllergenId, string>(
  UK_EU_ALLERGENS.map((item) => [item.id, item.label]),
);

export function getAllergenLabel(id: AllergenId): string {
  return ALLERGEN_LABEL_MAP.get(id) ?? id;
}

export function formatDistance(metres: number | null): string | null {
  if (metres === null || !Number.isFinite(metres)) {
    return null;
  }
  if (metres < 1000) {
    return `${Math.round(metres)} m`;
  }
  return `${(metres / 1000).toFixed(1)} km`;
}

export const SOURCE_TYPE_LABELS: Readonly<Record<SourceType, string>> = {
  official: "Official source",
  third_party: "Third-party source",
  user_uploaded: "User upload",
  unknown: "Source unknown",
};

export const SOURCE_SCOPE_LABELS: Readonly<Record<SourceScope, string>> = {
  branch: "Branch-specific",
  regional: "Regional",
  chain: "Chain-wide",
  unknown: "Scope unknown",
};

export const HALAL_RISK_FACTOR_LABELS: Readonly<Record<HalalRiskFactor, string>> = {
  pork_or_pork_derived: "Pork or pork-derived ingredient",
  alcohol_or_alcohol_derived: "Alcohol or alcohol-derived ingredient",
  gelatin_unverified_or_non_halal: "Gelatin (origin unverified or non-halal)",
  animal_derived_fat_or_enzyme: "Animal-derived fat or enzyme (e.g. rennet)",
  unverified_meat_source: "Unverified meat or poultry source",
  cross_contact_with_non_halal: "Possible cross-contact with non-halal items",
  other: "Other halal concern",
};
