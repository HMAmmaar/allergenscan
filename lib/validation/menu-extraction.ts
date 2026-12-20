import { z } from "zod";
import {
  ALLERGEN_IDS,
  ALLERGEN_STATUSES,
  CROSS_CONTACT_STATUSES,
  DISH_HALAL_STATUSES,
  HALAL_RISK_FACTORS,
  HALAL_VERIFICATION_LEVELS,
  RESTAURANT_HALAL_STATUSES,
  SOURCE_COMPLETENESS_LEVELS,
  SOURCE_TYPES,
  type AllergenId,
  type AllergenStatus,
  type CrossContactAssessment,
  type DishAllergenAssessment,
  type DishHalalAssessment,
  type DishHalalStatus,
  type HalalClaimRecord,
  type HalalRiskFactor,
  type HalalVerificationLevel,
  type MenuAnalysisResult,
  type MenuInputMethod,
  type MenuItem,
  type RestaurantHalalAssessment,
  type RestaurantHalalStatus,
  type SourceCompleteness,
  type SourceScope,
  type SourceType,
} from "@/types";
import {
  enforceAllergenInferredCap,
  enforceDishHalalInferredCap,
  enforceRestaurantHalalInferredCap,
  normalizeEvidenceType,
} from "@/lib/safety/inferred-cap";

/**
 * Untrusted Gemini JSON parser & conservative normalizer.
 *
 * Rules (AGENTS.md §8):
 * - Validate every AI response with Zod.
 * - On malformed, partial, invalid, or missing fields: fall back to `unknown`.
 * - NEVER upgrade a status because parsing failed.
 * - Apply deterministic inferred-evidence cap to every allergen and halal field.
 */

const looseRawPayloadSchema = z.object({
  restaurant: z
    .object({
      name: z.string().nullable().optional(),
      branch: z.string().nullable().optional(),
      source_type: z.string().nullable().optional(),
      country_code: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  source_completeness: z.string().nullable().optional(),
  restaurant_halal: z
    .object({
      status: z.string().nullable().optional(),
      evidence: z.string().nullable().optional(),
      evidence_type: z.string().nullable().optional(),
      certifying_body: z.string().nullable().optional(),
      verification_level: z.string().nullable().optional(),
      remaining_uncertainty: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  menu_items: z.array(z.unknown()).nullable().optional(),
  extraction_warnings: z.array(z.string()).nullable().optional(),
});

const ALLERGEN_ID_SET = new Set<string>(ALLERGEN_IDS);
const ALLERGEN_STATUS_SET = new Set<string>(ALLERGEN_STATUSES);
const COMPLETENESS_SET = new Set<string>(SOURCE_COMPLETENESS_LEVELS);
const SOURCE_TYPE_SET = new Set<string>(SOURCE_TYPES);
const DISH_HALAL_SET = new Set<string>(DISH_HALAL_STATUSES);
const RESTAURANT_HALAL_SET = new Set<string>(RESTAURANT_HALAL_STATUSES);
const HALAL_RISK_SET = new Set<string>(HALAL_RISK_FACTORS);
const HALAL_VERIFICATION_SET = new Set<string>(HALAL_VERIFICATION_LEVELS);
const CROSS_CONTACT_SET = new Set<string>(CROSS_CONTACT_STATUSES);

const ALLERGEN_ALIASES: Readonly<Record<string, AllergenId>> = {
  gluten: "cereals_containing_gluten",
  wheat: "cereals_containing_gluten",
  soy: "soybeans",
  soya: "soybeans",
  dairy: "milk",
  tree_nuts: "nuts",
  sulphites: "sulphur_dioxide_sulphites",
  sulfites: "sulphur_dioxide_sulphites",
  shellfish: "crustaceans",
};

function asNullableString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeAllergenId(raw: unknown): AllergenId | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase().replace(/[\s/-]+/g, "_");
  if (ALLERGEN_ID_SET.has(normalized)) {
    return normalized as AllergenId;
  }
  return ALLERGEN_ALIASES[normalized] ?? null;
}

function stripJsonCodeFences(input: string): string {
  const trimmed = input.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch?.[1]?.trim() ?? trimmed;
}

export interface NormalizationContext {
  readonly analysisId: string;
  readonly inputMethod: MenuInputMethod;
  readonly sourceType?: SourceType;
  readonly scope?: SourceScope;
  readonly sourceLabel: string;
  readonly sourceUrl?: string | null;
  readonly countryCode?: string | null;
  readonly accessedAt: string;
  readonly modelUsed?: string | null;
}

export function normalizeRawMenuExtraction(
  rawInput: unknown,
  context: NormalizationContext,
): MenuAnalysisResult {
  let hadParsingFallback = false;
  const warnings: string[] = [];

  let parsedUnknown: unknown = rawInput;
  if (typeof rawInput === "string") {
    try {
      parsedUnknown = JSON.parse(stripJsonCodeFences(rawInput));
    } catch {
      hadParsingFallback = true;
      warnings.push(
        "AI extraction returned malformed JSON. Fell back to conservative unknown state.",
      );
      parsedUnknown = null;
    }
  }

  const topParsed = looseRawPayloadSchema.safeParse(parsedUnknown);
  if (!topParsed.success) {
    hadParsingFallback = true;
    warnings.push(
      "AI extraction response did not match expected structure. No assumptions were made.",
    );
  }

  const data = topParsed.success ? topParsed.data : null;

  const rawCompleteness = data?.source_completeness;
  let sourceCompleteness: SourceCompleteness = "none";
  if (typeof rawCompleteness === "string" && COMPLETENESS_SET.has(rawCompleteness)) {
    sourceCompleteness = rawCompleteness as SourceCompleteness;
  } else if (rawCompleteness !== undefined && rawCompleteness !== null) {
    hadParsingFallback = true;
    sourceCompleteness = "none";
  }

  // Only allow "official" if caller verified it as official; never let AI self-promote an upload/third-party source to "official"
  const rawSourceType = data?.restaurant?.source_type;
  let resolvedSourceType: SourceType = context.sourceType ?? "unknown";
  if (!context.sourceType && typeof rawSourceType === "string" && SOURCE_TYPE_SET.has(rawSourceType)) {
    resolvedSourceType =
      rawSourceType === "official" ? "unknown" : (rawSourceType as SourceType);
  }

  const rawRestHalal = data?.restaurant_halal;
  let restaurantHalalStatus: RestaurantHalalStatus = "unknown";
  if (
    typeof rawRestHalal?.status === "string" &&
    RESTAURANT_HALAL_SET.has(rawRestHalal.status)
  ) {
    restaurantHalalStatus = rawRestHalal.status as RestaurantHalalStatus;
  } else if (rawRestHalal?.status) {
    hadParsingFallback = true;
  }

  const restHalalEvidenceType = normalizeEvidenceType(rawRestHalal?.evidence_type);
  const restVerificationLevel: HalalVerificationLevel =
    typeof rawRestHalal?.verification_level === "string" &&
    HALAL_VERIFICATION_SET.has(rawRestHalal.verification_level)
      ? (rawRestHalal.verification_level as HalalVerificationLevel)
      : "unknown";

  const restClaim: HalalClaimRecord | null = rawRestHalal?.evidence
    ? {
        verifiedScopeDescription:
          asNullableString(rawRestHalal.evidence) ?? "Scope unspecified",
        sourceLabel: context.sourceLabel,
        sourceUrl: context.sourceUrl ?? null,
        sourceType: resolvedSourceType,
        certifyingBody: asNullableString(rawRestHalal.certifying_body),
        restaurantOrBranchName:
          asNullableString(data?.restaurant?.branch) ??
          asNullableString(data?.restaurant?.name),
        scope: context.scope ?? "unknown",
        dateChecked: context.accessedAt,
        verificationLevel: restVerificationLevel,
        remainingUncertainty:
          asNullableString(rawRestHalal.remaining_uncertainty) ??
          "Confirm halal status directly with branch staff.",
      }
    : null;

  const restaurantHalal: RestaurantHalalAssessment =
    enforceRestaurantHalalInferredCap({
      status: restaurantHalalStatus,
      evidence: asNullableString(rawRestHalal?.evidence),
      evidenceType: restHalalEvidenceType,
      claim: restClaim,
    });

  const rawItems = Array.isArray(data?.menu_items) ? data.menu_items : [];
  if (data && !Array.isArray(data.menu_items) && data.menu_items !== undefined && data.menu_items !== null) {
    hadParsingFallback = true;
  }

  const items: MenuItem[] = [];

  for (let i = 0; i < rawItems.length; i += 1) {
    const rawItem = rawItems[i];
    if (!rawItem || typeof rawItem !== "object") {
      hadParsingFallback = true;
      continue;
    }
    const obj = rawItem as Record<string, unknown>;
    const name = asNullableString(obj.name);
    if (!name) {
      hadParsingFallback = true;
      continue;
    }

    const declaredIngredients = Array.isArray(obj.ingredients)
      ? obj.ingredients
          .map((ing) => asNullableString(ing))
          .filter((ing): ing is string => ing !== null)
      : [];

    // Allergens
    const allergens: DishAllergenAssessment[] = [];
    if (Array.isArray(obj.allergens)) {
      for (const rawAllergen of obj.allergens) {
        if (!rawAllergen || typeof rawAllergen !== "object") {
          hadParsingFallback = true;
          continue;
        }
        const aObj = rawAllergen as Record<string, unknown>;
        const allergenId = normalizeAllergenId(aObj.allergen);
        if (!allergenId) {
          hadParsingFallback = true;
          continue;
        }
        let status: AllergenStatus = "unknown";
        if (
          typeof aObj.status === "string" &&
          ALLERGEN_STATUS_SET.has(aObj.status)
        ) {
          status = aObj.status as AllergenStatus;
        } else {
          hadParsingFallback = true;
        }
        const evidenceType = normalizeEvidenceType(aObj.evidence_type);
        const capped = enforceAllergenInferredCap({
          allergen: allergenId,
          status,
          evidence: asNullableString(aObj.evidence),
          evidenceType,
          sourceCompleteness,
        });
        allergens.push(capped);
      }
    } else if (obj.allergens !== undefined && obj.allergens !== null) {
      hadParsingFallback = true;
    }

    // Cross-contact
    let crossContact: CrossContactAssessment = {
      status: "unavailable",
      evidence: null,
      evidenceType: "unknown",
      affectedAllergens: [],
    };
    if (obj.cross_contact && typeof obj.cross_contact === "object") {
      const cc = obj.cross_contact as Record<string, unknown>;
      const ccStatus =
        typeof cc.status === "string" && CROSS_CONTACT_SET.has(cc.status)
          ? (cc.status as CrossContactAssessment["status"])
          : "unavailable";
      const ccAffected = Array.isArray(cc.affected_allergens)
        ? cc.affected_allergens
            .map((a) => normalizeAllergenId(a))
            .filter((a): a is AllergenId => a !== null)
        : [];
      crossContact = {
        status: ccStatus,
        evidence: asNullableString(cc.evidence),
        evidenceType: normalizeEvidenceType(cc.evidence_type),
        affectedAllergens: ccAffected,
      };
    }

    // Dish Halal
    let rawDishHalalStatus: DishHalalStatus = "unknown";
    let dishHalalEvidence: string | null = null;
    let dishHalalEvidenceType = normalizeEvidenceType(undefined);
    let dishRiskFactors: HalalRiskFactor[] = [];
    let dishHalalClaim: HalalClaimRecord | null = null;

    if (obj.halal && typeof obj.halal === "object") {
      const hObj = obj.halal as Record<string, unknown>;
      if (typeof hObj.status === "string" && DISH_HALAL_SET.has(hObj.status)) {
        rawDishHalalStatus = hObj.status as DishHalalStatus;
      } else if (hObj.status !== undefined && hObj.status !== null) {
        hadParsingFallback = true;
      }
      dishHalalEvidence = asNullableString(hObj.evidence);
      dishHalalEvidenceType = normalizeEvidenceType(hObj.evidence_type);

      if (Array.isArray(hObj.risk_factors)) {
        dishRiskFactors = hObj.risk_factors
          .filter(
            (rf): rf is HalalRiskFactor =>
              typeof rf === "string" && HALAL_RISK_SET.has(rf),
          );
      }

      const vLevel: HalalVerificationLevel =
        typeof hObj.verification_level === "string" &&
        HALAL_VERIFICATION_SET.has(hObj.verification_level)
          ? (hObj.verification_level as HalalVerificationLevel)
          : dishHalalEvidenceType === "inferred"
            ? "inferred"
            : "unknown";

      if (dishHalalEvidence || hObj.certifying_body) {
        dishHalalClaim = {
          verifiedScopeDescription:
            asNullableString(hObj.verified_scope_description) ??
            dishHalalEvidence ??
            "Dish halal claim",
          sourceLabel: context.sourceLabel,
          sourceUrl: context.sourceUrl ?? null,
          sourceType: resolvedSourceType,
          certifyingBody: asNullableString(hObj.certifying_body),
          restaurantOrBranchName:
            asNullableString(data?.restaurant?.branch) ??
            asNullableString(data?.restaurant?.name),
          scope: context.scope ?? "unknown",
          dateChecked: context.accessedAt,
          verificationLevel: vLevel,
          remainingUncertainty:
            asNullableString(hObj.remaining_uncertainty) ??
            "Confirm halal preparation and ingredient origin with restaurant staff.",
        };
      }
    } else {
      hadParsingFallback = true;
    }

    const halal: DishHalalAssessment = enforceDishHalalInferredCap({
      status: rawDishHalalStatus,
      evidence: dishHalalEvidence,
      evidenceType: dishHalalEvidenceType,
      riskFactors: dishRiskFactors,
      claim: dishHalalClaim,
    });

    items.push({
      id: `item-${i + 1}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32)}`,
      name,
      section: asNullableString(obj.section),
      description: asNullableString(obj.description),
      declaredIngredients,
      rawSourceText: asNullableString(obj.raw_source_text),
      sourceCompleteness,
      allergens,
      crossContact,
      halal,
      photo: null,
    });
  }

  if (Array.isArray(data?.extraction_warnings)) {
    warnings.push(...data.extraction_warnings);
  }

  return {
    analysisId: context.analysisId,
    restaurantName: asNullableString(data?.restaurant?.name),
    branchLabel: asNullableString(data?.restaurant?.branch),
    source: {
      inputMethod: context.inputMethod,
      sourceType: resolvedSourceType,
      scope: context.scope ?? "unknown",
      sourceLabel: context.sourceLabel,
      sourceUrl: context.sourceUrl ?? null,
      countryCode:
        asNullableString(data?.restaurant?.country_code) ??
        context.countryCode ??
        null,
      accessedAt: context.accessedAt,
      sourceCompleteness,
    },
    restaurantHalal,
    items,
    conflicts: [],
    warnings,
    modelUsed: context.modelUsed ?? null,
    analysedAt: context.accessedAt,
    hadParsingFallback,
  };
}
