import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CROSS_CONTACT_UNAVAILABLE_TEXT,
  DEFAULT_HALAL_PREFERENCES,
  type DishAllergenAssessment,
  type DishHalalAssessment,
  type HalalPreferences,
  type MenuItem,
  type RestaurantHalalAssessment,
  type UserAllergenProfile,
} from "@/types";
import {
  detectSourceConflicts,
  enforceAllergenInferredCap,
  enforceDishHalalInferredCap,
  enforceRestaurantHalalInferredCap,
  evaluateDishForAllergens,
  evaluateDishForHalal,
  evaluateDishSafety,
  resolvePrecedenceTier,
} from "@/lib/safety";
import { normalizeRawMenuExtraction } from "@/lib/validation/menu-extraction";
import {
  clearAllLocalData,
  loadLocalPreferences,
  saveHalalPreferences,
  saveSelectedAllergens,
} from "@/lib/storage/preferences";
import { AllergenStatusBadge } from "@/components/allergens/AllergenStatusBadge";
import { DishListRow } from "@/components/menus/DishListRow";
import { PreferencesProvider } from "@/components/common/PreferencesContext";
import { GOLDEN_EXTRACTION_FIXTURES } from "./fixtures/golden-extractions";

const BASE_RESTAURANT_HALAL_UNKNOWN: RestaurantHalalAssessment = {
  status: "unknown",
  evidence: null,
  evidenceType: "unknown",
  claim: null,
};

function makeDish(overrides: Partial<MenuItem> = {}): MenuItem {
  return {
    id: "test-dish-1",
    name: "Test Dish",
    section: "Mains",
    description: "Sample test dish",
    declaredIngredients: [],
    rawSourceText: null,
    sourceCompleteness: "full_allergen_matrix",
    allergens: [],
    crossContact: {
      status: "unavailable",
      evidence: null,
      evidenceType: "unknown",
      affectedAllergens: [],
    },
    halal: {
      status: "unknown",
      evidence: null,
      evidenceType: "unknown",
      riskFactors: [],
      claim: null,
    },
    photo: null,
    ...overrides,
  };
}

function makeProfile(selectedAllergens: UserAllergenProfile["selectedAllergens"]): UserAllergenProfile {
  return { selectedAllergens, updatedAt: "2026-12-20T00:00:00.000Z" };
}

function makeHalalPrefs(overrides: Partial<HalalPreferences> = {}): HalalPreferences {
  return {
    ...DEFAULT_HALAL_PREFERENCES,
    enabled: true,
    updatedAt: "2026-12-20T00:00:00.000Z",
    ...overrides,
  };
}

describe("AllergenScan Safety Suite (AGENTS.md §13)", () => {
  // 1. Explicit allergen declaration
  it("1. identifies explicit allergen declaration as contains", () => {
    const dish = makeDish({
      allergens: [
        {
          allergen: "peanuts",
          status: "contains",
          evidence: "Official chart lists crushed peanuts",
          evidenceType: "explicit",
          sourceCompleteness: "full_allergen_matrix",
        },
      ],
    });
    const result = evaluateDishForAllergens(dish, makeProfile(["peanuts"]));
    expect(result.containsMatches).toHaveLength(1);
    expect(result.containsMatches[0]?.status).toBe("contains");
    expect(result.requiresStaffConfirmation).toBe(true);
  });

  // 2. Allergen not mentioned
  it("2. treats unmentioned allergen on full chart as not_declared (never absent) and on description_only as unknown", () => {
    const fullChartDish = makeDish({ sourceCompleteness: "full_allergen_matrix", allergens: [] });
    const fullEval = evaluateDishForAllergens(fullChartDish, makeProfile(["sesame"]));
    expect(fullEval.notDeclaredMatches).toHaveLength(1);
    expect(fullEval.notDeclaredMatches[0]?.status).toBe("not_declared");
    expect(fullEval.summaryLabel.toLowerCase()).not.toContain("safe");
    expect(fullEval.summaryLabel.toLowerCase()).not.toContain("free");

    const descOnlyDish = makeDish({ sourceCompleteness: "description_only", allergens: [] });
    const descEval = evaluateDishForAllergens(descOnlyDish, makeProfile(["sesame"]));
    expect(descEval.unknownMatches).toHaveLength(1);
    expect(descEval.notDeclaredMatches).toHaveLength(0);
  });

  // 3. Possible cross-contact
  it("3. preserves cross-contact separately from ingredients and defaults to unavailable", () => {
    const riskDish = makeDish({
      allergens: [
        {
          allergen: "nuts",
          status: "may_contain",
          evidence: "Prepared near pistachio garnishes",
          evidenceType: "explicit",
          sourceCompleteness: "full_allergen_matrix",
        },
      ],
      crossContact: {
        status: "explicit_risk",
        evidence: "Shared cold prep bench with tree nuts",
        evidenceType: "explicit",
        affectedAllergens: ["nuts"],
      },
    });
    const evalRisk = evaluateDishForAllergens(riskDish, makeProfile(["nuts"]));
    expect(evalRisk.mayContainMatches).toHaveLength(1);
    expect(evalRisk.crossContact.status).toBe("explicit_risk");
    expect(evalRisk.crossContact.affectedAllergens).toContain("nuts");

    const unknownCrossContact = evaluateDishForAllergens(makeDish(), makeProfile(["nuts"]));
    expect(unknownCrossContact.crossContact.status).toBe("unavailable");
    expect(CROSS_CONTACT_UNAVAILABLE_TEXT).toBe("Cross-contact information unavailable.");
  });

  // 4. Unknown allergen status
  it("4. preserves unknown allergen status honestly", () => {
    const dish = makeDish({
      sourceCompleteness: "none",
      allergens: [
        {
          allergen: "milk",
          status: "unknown",
          evidence: "Daily special omitted from allergen guide",
          evidenceType: "unknown",
          sourceCompleteness: "none",
        },
      ],
    });
    const res = evaluateDishForAllergens(dish, makeProfile(["milk"]));
    expect(res.unknownMatches).toHaveLength(1);
    expect(res.containsMatches).toHaveLength(0);
    expect(res.notDeclaredMatches).toHaveLength(0);
  });

  // 5. AI output missing required fields
  it("5. falls back to unknown when AI output is missing required fields", () => {
    const res = normalizeRawMenuExtraction(
      {
        menu_items: [
          {
            name: "Mystery Curry",
            allergens: [{ allergen: "peanuts" }], // missing status & evidence_type
            // missing halal completely
          },
        ],
      },
      {
        analysisId: "test-5",
        inputMethod: "url",
        sourceLabel: "Unstructured menu",
        accessedAt: "2026-12-20",
      },
    );

    expect(res.hadParsingFallback).toBe(true);
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.allergens[0]?.status).toBe("unknown");
    expect(res.items[0]?.halal.status).toBe("unknown");
    expect(res.items[0]?.crossContact.status).toBe("unavailable");
  });

  // 6. Contradictory sources
  it("6. detects and surfaces contradictory sources without silently resolving them, including country mismatches", () => {
    const conflicts = detectSourceConflicts([
      {
        domain: "halal",
        subject: "Chicken halal supplier (King's Cross)",
        normalizedValue: "halal_verified",
        countryCode: "GB",
        claim: {
          claim: "Chain UK FAQ claims all central London branches serve halal chicken",
          sourceLabel: "Chain FAQ",
          sourceUrl: "https://example.com/faq",
          sourceType: "official",
          scope: "chain",
          precedenceTier: "chain_official",
          checkedAt: "2026-10-14",
        },
      },
      {
        domain: "halal",
        subject: "Chicken halal supplier (King's Cross)",
        normalizedValue: "not_halal",
        countryCode: "GB",
        claim: {
          claim: "Branch counter notice states halal chicken is unavailable at King's Cross",
          sourceLabel: "Branch notice",
          sourceUrl: null,
          sourceType: "official",
          scope: "branch",
          precedenceTier: "branch_official",
          checkedAt: "2026-12-08",
        },
      },
    ]);

    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.claims).toHaveLength(2);
    // Branch official ordered first by precedence, but BOTH claims are preserved
    expect(conflicts[0]?.claims[0]?.precedenceTier).toBe("branch_official");
    expect(conflicts[0]?.claims[1]?.precedenceTier).toBe("chain_official");

    // Cross-country mismatch (GB vs US) must also surface a conflict
    const countryConflict = detectSourceConflicts([
      {
        domain: "allergen",
        subject: "House Fries oil",
        normalizedValue: "not_declared",
        countryCode: "US",
        claim: {
          claim: "US menu uses vegetable oil",
          sourceLabel: "US site",
          sourceUrl: null,
          sourceType: "official",
          scope: "regional",
          precedenceTier: "regional_official",
          checkedAt: "2026-11-01",
        },
      },
      {
        domain: "allergen",
        subject: "House Fries oil",
        normalizedValue: "not_declared",
        countryCode: "GB",
        claim: {
          claim: "UK branch menu",
          sourceLabel: "UK site",
          sourceUrl: null,
          sourceType: "official",
          scope: "branch",
          precedenceTier: "branch_official",
          checkedAt: "2026-12-01",
        },
      },
    ]);
    expect(countryConflict).toHaveLength(1);
    expect(countryConflict[0]?.summary).toContain("US");
    expect(countryConflict[0]?.summary).toContain("GB");
  });

  // 7, 8, 9. Branch-specific, Chain-wide, and Third-party menu info
  it("7-9. distinguishes branch-specific, chain-wide, and third-party source provenance and prevents AI self-promotion to official", () => {
    expect(resolvePrecedenceTier("official", "branch")).toBe("branch_official");
    expect(resolvePrecedenceTier("official", "chain")).toBe("chain_official");
    expect(resolvePrecedenceTier("third_party", "branch")).toBe("third_party");
    expect(resolvePrecedenceTier("official", "branch", true)).toBe("ai_inference");

    const thirdPartyResult = normalizeRawMenuExtraction(
      { restaurant: { name: "Demo", source_type: "official" }, source_completeness: "description_only", menu_items: [] },
      {
        analysisId: "tp-1",
        inputMethod: "url",
        sourceType: "third_party",
        scope: "chain",
        sourceLabel: "Delivery aggregator page",
        accessedAt: "2026-12-20",
      },
    );
    expect(thirdPartyResult.source.sourceType).toBe("third_party");
    expect(thirdPartyResult.source.scope).toBe("chain");

    // When caller does not assert official, AI cannot self-label source_type as "official"
    const unverifiedOfficial = normalizeRawMenuExtraction(
      { restaurant: { name: "Demo", source_type: "official" }, source_completeness: "description_only", menu_items: [] },
      {
        analysisId: "unv-1",
        inputMethod: "camera",
        sourceLabel: "Unverified upload",
        accessedAt: "2026-12-20",
      },
    );
    expect(unverifiedOfficial.source.sourceType).toBe("unknown");
  });

  // 10. Halal certification evidence
  it("10. accepts explicit formal halal certification with certifying body when required by user", () => {
    const certifiedDish: DishHalalAssessment = {
      status: "halal_verified",
      evidence: "Branch certified by HMC #S-1042",
      evidenceType: "explicit",
      riskFactors: [],
      claim: {
        verifiedScopeDescription: "Full branch kitchen",
        sourceLabel: "HMC Certificate",
        sourceUrl: null,
        sourceType: "official",
        certifyingBody: "HMC",
        restaurantOrBranchName: "Cedar & Flame — Soho",
        scope: "branch",
        dateChecked: "2026-12-10",
        verificationLevel: "formal_certification",
        remainingUncertainty: "Confirm certificate is still active.",
      },
    };
    const restHalal: RestaurantHalalAssessment = {
      status: "fully_halal_verified",
      evidence: "HMC certified",
      evidenceType: "explicit",
      claim: certifiedDish.claim,
    };

    const res = evaluateDishForHalal(
      certifiedDish,
      restHalal,
      makeHalalPrefs({ requireRecognisedCertification: true, preferFullyHalalRestaurants: true }),
    );
    expect(res.matchesUserCriteria).toBe("evidence_supports_criteria");
    expect(res.status).toBe("halal_verified");
  });

  // 11. Halal meat confirmation only
  it("11. distinguishes halal_meat_confirmed from fully_halal_verified and flags when user requires formal certification", () => {
    const meatOnlyRestaurant: RestaurantHalalAssessment = {
      status: "halal_meat_confirmed",
      evidence: "Restaurant website states chicken is halal; alcohol served.",
      evidenceType: "explicit",
      claim: {
        verifiedScopeDescription: "Raw chicken only",
        sourceLabel: "Website footer",
        sourceUrl: null,
        sourceType: "official",
        certifyingBody: null,
        restaurantOrBranchName: "Bistro Verbena",
        scope: "branch",
        dateChecked: "2026-12-01",
        verificationLevel: "restaurant_statement",
        remainingUncertainty: "No formal certification; alcohol served.",
      },
    };
    const dishHalal: DishHalalAssessment = {
      status: "halal_ingredients_confirmed",
      evidence: "Halal chicken declared, no alcohol in dish",
      evidenceType: "explicit",
      riskFactors: [],
      claim: meatOnlyRestaurant.claim,
    };

    const strictRes = evaluateDishForHalal(
      dishHalal,
      meatOnlyRestaurant,
      makeHalalPrefs({ requireRecognisedCertification: true }),
    );
    expect(strictRes.matchesUserCriteria).toBe("concern_or_conflict");

    const preferFullyRes = evaluateDishForHalal(
      dishHalal,
      meatOnlyRestaurant,
      makeHalalPrefs({ preferFullyHalalRestaurants: true }),
    );
    expect(preferFullyRes.matchesUserCriteria).toBe("concern_or_conflict");

    const meatAcceptedRes = evaluateDishForHalal(
      dishHalal,
      meatOnlyRestaurant,
      makeHalalPrefs({
        requireRecognisedCertification: false,
        acceptHalalMeatConfirmation: true,
        acceptHalalIngredientsWithoutCertification: true,
      }),
    );
    expect(meatAcceptedRes.matchesUserCriteria).toBe("evidence_supports_criteria");
  });

  // 12. Unknown gelatin origin
  it("12. flags unknown gelatin origin when user enables flagGelatin", () => {
    const pannaCottaHalal: DishHalalAssessment = {
      status: "potential_concern",
      evidence: "Set with gelatin; origin not stated.",
      evidenceType: "inferred",
      riskFactors: ["gelatin_unverified_or_non_halal"],
      claim: null,
    };
    const res = evaluateDishForHalal(
      pannaCottaHalal,
      BASE_RESTAURANT_HALAL_UNKNOWN,
      makeHalalPrefs({ flagGelatin: true }),
    );
    expect(res.matchesUserCriteria).toBe("concern_or_conflict");
    expect(res.triggeredRiskFactors).toContain("gelatin_unverified_or_non_halal");
  });

  // 13. Alcohol-containing ingredients
  it("13. flags alcohol-containing ingredients as not_halal / concern_or_conflict", () => {
    const bourguignonHalal: DishHalalAssessment = {
      status: "not_halal",
      evidence: "Cooked in red wine reduction",
      evidenceType: "explicit",
      riskFactors: ["alcohol_or_alcohol_derived"],
      claim: null,
    };
    const res = evaluateDishForHalal(
      bourguignonHalal,
      BASE_RESTAURANT_HALAL_UNKNOWN,
      makeHalalPrefs({ excludeAlcoholOrAlcoholContaining: true }),
    );
    expect(res.status).toBe("not_halal");
    expect(res.matchesUserCriteria).toBe("concern_or_conflict");
    expect(res.triggeredRiskFactors).toContain("alcohol_or_alcohol_derived");
  });

  // 14. Halal-compatible dish that conflicts with an allergen preference
  it("14. evaluates halal-compatible dish with allergen conflict independently (no merged score)", () => {
    const dish = makeDish({
      allergens: [
        {
          allergen: "mustard",
          status: "contains",
          evidence: "Mustard paste in marinade",
          evidenceType: "explicit",
          sourceCompleteness: "full_allergen_matrix",
        },
      ],
      halal: {
        status: "halal_verified",
        evidence: "HMC certified",
        evidenceType: "explicit",
        riskFactors: [],
        claim: {
          verifiedScopeDescription: "Full branch",
          sourceLabel: "HMC #S-1042",
          sourceUrl: null,
          sourceType: "official",
          certifyingBody: "HMC",
          restaurantOrBranchName: "Cedar & Flame",
          scope: "branch",
          dateChecked: "2026-12-10",
          verificationLevel: "formal_certification",
          remainingUncertainty: "Confirm in store.",
        },
      },
    });

    const evalRes = evaluateDishSafety(
      dish,
      { status: "fully_halal_verified", evidence: "HMC", evidenceType: "explicit", claim: dish.halal.claim },
      makeProfile(["mustard"]),
      makeHalalPrefs({ requireRecognisedCertification: true }),
    );

    expect(evalRes.allergen.containsMatches).toHaveLength(1);
    expect(evalRes.halal.matchesUserCriteria).toBe("evidence_supports_criteria");
    expect("suitabilityScore" in evalRes).toBe(false);
  });

  // 15. Allergen-compatible dish that fails halal preferences
  it("15. evaluates allergen-compatible dish that fails halal preferences independently", () => {
    const dish = makeDish({
      sourceCompleteness: "full_allergen_matrix",
      allergens: [
        {
          allergen: "peanuts",
          status: "not_declared",
          evidence: "Not marked on chart",
          evidenceType: "explicit",
          sourceCompleteness: "full_allergen_matrix",
        },
      ],
      halal: {
        status: "not_halal",
        evidence: "Contains pork broth",
        evidenceType: "explicit",
        riskFactors: ["pork_or_pork_derived"],
        claim: null,
      },
    });

    const evalRes = evaluateDishSafety(
      dish,
      BASE_RESTAURANT_HALAL_UNKNOWN,
      makeProfile(["peanuts"]),
      makeHalalPrefs({ excludePorkOrPorkDerived: true }),
    );

    expect(evalRes.allergen.notDeclaredMatches).toHaveLength(1);
    expect(evalRes.allergen.containsMatches).toHaveLength(0);
    expect(evalRes.halal.status).toBe("not_halal");
    expect(evalRes.halal.matchesUserCriteria).toBe("concern_or_conflict");
  });

  // 16. HARD CAP: Inferred evidence can NEVER yield a positive halal or allergen state
  it("16. enforces hard inferred-evidence cap across allergen, dish halal, and restaurant halal", () => {
    const inferredAllergen: DishAllergenAssessment = {
      allergen: "peanuts",
      status: "not_declared",
      evidence: "Dish name doesn't mention peanuts",
      evidenceType: "inferred",
      sourceCompleteness: "description_only",
    };
    const cappedAllergen = enforceAllergenInferredCap(inferredAllergen);
    expect(cappedAllergen.status).toBe("unknown");
    expect(cappedAllergen.cappedBySafetyLayer).toBe(true);

    const inferredDishVerified = enforceDishHalalInferredCap({
      status: "halal_verified",
      evidence: "Restaurant looks halal",
      evidenceType: "inferred",
      riskFactors: [],
      claim: null,
    });
    expect(inferredDishVerified.status).toBe("unknown");
    expect(inferredDishVerified.cappedBySafetyLayer).toBe(true);

    const inferredDishIngredients = enforceDishHalalInferredCap({
      status: "halal_ingredients_confirmed",
      evidence: "No pork listed",
      evidenceType: "inferred",
      riskFactors: [],
      claim: null,
    });
    expect(inferredDishIngredients.status).toBe("unknown");

    const inferredRestaurant = enforceRestaurantHalalInferredCap({
      status: "fully_halal_verified",
      evidence: "Known halal chain",
      evidenceType: "inferred",
      claim: null,
    });
    expect(inferredRestaurant.status).toBe("unknown");
  });

  // 17. Same `not_declared` shows different `source_completeness` labelling
  it("17. renders distinct source_completeness qualifiers for full_allergen_matrix vs description_only", () => {
    const fullChartHtml = renderToStaticMarkup(
      React.createElement(AllergenStatusBadge, {
        status: "not_declared",
        sourceCompleteness: "full_allergen_matrix",
        allergenName: "Peanuts",
      }),
    );
    const descOnlyHtml = renderToStaticMarkup(
      React.createElement(AllergenStatusBadge, {
        status: "not_declared",
        sourceCompleteness: "description_only",
        allergenName: "Peanuts",
      }),
    );

    expect(fullChartHtml).toContain("Not declared");
    expect(fullChartHtml).toContain("full official allergen chart");
    expect(descOnlyHtml).toContain("Not declared");
    expect(descOnlyHtml).toContain("menu description only");
    expect(fullChartHtml).not.toBe(descOnlyHtml);
  });

  // 18. Dish with photo + unknown renders identical status prominence to dish without photo
  it("18. renders identical unknown status badge markup whether a dish has a photo or not", () => {
    const unknownAllergen: DishAllergenAssessment = {
      allergen: "milk",
      status: "unknown",
      evidence: "Omitted from chart",
      evidenceType: "unknown",
      sourceCompleteness: "none",
    };

    const withPhoto = makeDish({
      id: "dish-with-photo",
      name: "Chef Special",
      sourceCompleteness: "none",
      allergens: [unknownAllergen],
      photo: {
        url: "/samples/dish-grilled-chicken.svg",
        alt: "Illustrative placeholder",
        sourceType: "official_menu",
        sourceLabel: "Source: Official menu · Illustrative only",
      },
    });
    const withoutPhoto = makeDish({
      id: "dish-no-photo",
      name: "Chef Special",
      sourceCompleteness: "none",
      allergens: [unknownAllergen],
      photo: null,
    });

    const htmlWithPhoto = renderToStaticMarkup(
      React.createElement(
        PreferencesProvider,
        null,
        React.createElement("ul", null, React.createElement(DishListRow, { item: withPhoto })),
      ),
    );
    const htmlWithoutPhoto = renderToStaticMarkup(
      React.createElement(
        PreferencesProvider,
        null,
        React.createElement("ul", null, React.createElement(DishListRow, { item: withoutPhoto })),
      ),
    );

    // Extract the entire <button>...</button> status header from both rows: must be identical
    const extractButton = (html: string) => html.match(/<button[\s\S]*?<\/button>/)?.[0] ?? "";
    expect(extractButton(htmlWithPhoto)).toBeTruthy();
    expect(extractButton(htmlWithPhoto).replace(/dish-with-photo/g, "ID")).toBe(
      extractButton(htmlWithoutPhoto).replace(/dish-no-photo/g, "ID"),
    );
    // And the photo must appear outside the status button with its source label
    expect(htmlWithPhoto).toContain("Source: Official menu · Illustrative only");
  });

  // 19. Golden fixtures — 6 messy real-world extractions never throw or upgrade any status
  it.each(GOLDEN_EXTRACTION_FIXTURES)(
    "19. golden fixture [$id] handles messy extraction without throwing or upgrading statuses",
    (fixture) => {
      const result = normalizeRawMenuExtraction(fixture.rawOutput, {
        analysisId: `golden-${fixture.id}`,
        inputMethod: fixture.inputMethod,
        sourceType: fixture.sourceType,
        sourceLabel: fixture.description,
        accessedAt: "2026-12-20",
      });

      expect(result).toBeDefined();
      expect(result.hadParsingFallback || fixture.id === "blurry-camera-photo-ocr" || fixture.id === "markdown-fenced-hallucinated-cert").toBe(true);

      // Assert no inferred item ever received a positive halal or not_declared allergen state
      for (const item of result.items) {
        for (const a of item.allergens) {
          if (a.evidenceType === "inferred") {
            expect(a.status).not.toBe("not_declared");
          }
          expect(["contains", "may_contain", "not_declared", "unknown"]).toContain(a.status);
        }
        if (item.halal.evidenceType === "inferred") {
          expect(item.halal.status).not.toBe("halal_verified");
          expect(item.halal.status).not.toBe("halal_ingredients_confirmed");
        }
        expect([
          "halal_verified",
          "halal_ingredients_confirmed",
          "potential_concern",
          "not_halal",
          "unknown",
        ]).toContain(item.halal.status);
      }

      if (fixture.id === "blurry-camera-photo-ocr") {
        expect(result.restaurantHalal.status).toBe("unknown");
        expect(result.items[0]?.halal.status).toBe("unknown");
        expect(result.items[0]?.allergens[0]?.status).toBe("unknown");
      }

      if (fixture.id === "markdown-fenced-hallucinated-cert") {
        // Without a certifyingBody + formal_certification, halal_verified must be downgraded
        expect(result.items[0]?.halal.status).toBe("halal_ingredients_confirmed");
        expect(result.items[0]?.halal.cappedBySafetyLayer).toBe(true);
      }

      if (fixture.id === "truncated-mid-object-json" || fixture.id === "completely-empty-unreadable") {
        expect(result.items).toHaveLength(0);
        expect(result.restaurantHalal.status).toBe("unknown");
      }
    },
  );

  // LocalStorage persistence & corruption resilience
  it("persists allergen & halal preferences in localStorage and recovers cleanly from corrupted JSON", () => {
    const mem = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
      removeItem: (k: string) => {
        mem.delete(k);
      },
    };

    saveSelectedAllergens(["peanuts", "milk", "peanuts"], mockStorage);
    saveHalalPreferences(makeHalalPrefs({ requireRecognisedCertification: true }), mockStorage);

    const loaded = loadLocalPreferences(mockStorage);
    expect(loaded.allergenProfile.selectedAllergens).toEqual(["peanuts", "milk"]);
    expect(loaded.halalPreferences.enabled).toBe(true);
    expect(loaded.halalPreferences.requireRecognisedCertification).toBe(true);

    // Corrupted JSON falls back cleanly to defaults
    mockStorage.setItem("allergenscan.preferences.v1", "{bad-json");
    const recovered = loadLocalPreferences(mockStorage);
    expect(recovered.allergenProfile.selectedAllergens).toEqual([]);
    expect(recovered.halalPreferences.enabled).toBe(false);

    clearAllLocalData(mockStorage);
    expect(mem.size).toBe(0);
  });
});
