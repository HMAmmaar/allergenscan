---
name: halal-verification
description: Enforces separate, evidence-based halal classification, branch-level verification, certification vs self-declaration provenance, granular user preferences, ingredient risk checks, and the inferred-evidence cap. Apply whenever modifying halal types, logic, prompts, tests, or UI.
---

# Halal Verification Rules

**Core principle:** *Halal status is a separate evidence-based assessment, never an assumption or a merged score.* A restaurant's reputation, cuisine, or lack of obvious pork is never proof that a dish or branch is halal.

## Separation & Preference Rules

1. **Strictly separate from allergens:** Never merge halal and allergen evaluations into a single "suitability score", badge, or pass/fail verdict. A dish can be allergen-compatible but not halal, halal but containing an allergen, both, neither, or unknown.
2. **Respect user interpretation:** Never impose a single halal definition. Expose granular preferences with plain-language explanations for each:
   - Require recognised formal certification
   - Accept confirmation that meat is halal
   - Accept halal ingredients without formal certification
   - Prefer fully halal restaurants
   - Exclude pork and pork-derived ingredients
   - Exclude alcohol and alcohol-containing ingredients
   - Flag gelatin (especially unverified origin)
   - Flag animal-derived fats and ingredients (e.g. lard, tallow, rennet, enzymes)

## Status Model Rules

3. **Restaurant-level statuses (exact 5):**
   `fully_halal_verified | partially_halal | halal_meat_confirmed | not_halal | unknown`
4. **Dish-level statuses (exact 5):**
   `halal_verified | halal_ingredients_confirmed | potential_concern | not_halal | unknown`
5. **Never over-infer scope:**
   - Never classify an entire restaurant as `fully_halal_verified` just because it serves halal meat (`halal_meat_confirmed` ≠ fully halal).
   - Never classify a dish as halal because it contains no obvious pork.
   - Check meat source, certification, gelatin, animal fats/enzymes, alcohol, sauces/marinades, ingredient origin, and cross-contact/preparation where evidence exists. If origin is unknown, state that explicitly.

## Provenance & Inferred-Evidence Cap

6. **Hard inferred-evidence cap:** `evidence_type: "inferred"` can **never** produce `halal_verified` or `halal_ingredients_confirmed`. Inferred evidence may only raise `potential_concern` / `not_halal` warnings (clearly labelled as inferred) or yield `unknown`.
7. **Distinguish certification from self-declaration:** Never conflate a restaurant's own statement with formal third-party certification. Never invent a certifying body or imply endorsement without explicit source evidence.
8. **Mandatory provenance record** on every halal claim:
   - What specifically was verified (e.g. chicken supplier only vs whole kitchen)
   - Source (URL, document, upload, statement) and source type (`official | third_party | user_uploaded | unknown`)
   - Branch/restaurant and scope (`branch | regional | chain | unknown`)
   - Date checked
   - Verification level (`formal_certification | restaurant_statement | ingredient_only | inferred | unknown`)
   - Remaining uncertainty
9. **Branch isolation & conflicts:** Chain halal policies frequently vary by branch and country. Never apply one branch's halal status to another or UK info to non-UK branches. If sources conflict, surface the conflict explicitly; never hide it.
10. **Conservative parsing fallback:** Missing, partial, or malformed AI output degrades to `unknown`.

## Visual Rules

11. **Zero green on halal results.** Positive-evidence halal statuses (`fully_halal_verified`, `halal_verified`, `halal_ingredients_confirmed`, `halal_meat_confirmed`, `partially_halal`) use crisp **neutral** styling with explicit text labels and source provenance — never a green tick of approval. Concerns use amber (`potential_concern`) or red (`not_halal`), and `unknown` uses dashed/hatched neutral.
12. **Persistent safety banner:** Results must display `"AI-assisted analysis can miss ingredients. Confirm allergens and halal status with restaurant staff."`
