---
name: allergen-safety
description: Enforces conservative, evidence-based allergen handling across types, Gemini extraction, deterministic safety logic, tests, and UI. Apply whenever modifying allergen models, analysis pipelines, prompts, Zod schemas, safety evaluators, dish displays, or image handling.
---

# Allergen Safety Rules

**Core principle:** *AllergenScan communicates evidence, not assumptions.* Never trade safety or honesty for convenience, completeness, or polish. When uncertain, always implement the conservative behaviour.

## Mandatory Model Rules

1. **All 14 UK/EU major allergens:** Support every one with clear, full names and no unexplained abbreviations:
   - Cereals containing gluten, crustaceans, eggs, fish, peanuts, soybeans, milk, nuts, celery, mustard, sesame, sulphur dioxide/sulphites, lupin, molluscs.
2. **Exact four statuses — never invent a fifth:**
   - `contains`: source explicitly states the allergen is an ingredient.
   - `may_contain`: source explicitly states possible presence or cross-contact.
   - `not_declared`: source does not declare it. **Never implies the dish is free of it or safe.**
   - `unknown`: insufficient information.
   - Forbidden labels: `"safe"`, `"allergen-free"`, `"gluten-free"` (unless quoted verbatim as an attributed source claim, never as AllergenScan's verdict), `"guaranteed"`, `"clear"`.
3. **Separate `source_completeness` field:** Always store and display `full_allergen_matrix | ingredient_list | description_only | none` alongside `not_declared` statuses (e.g., `"Not declared — full official allergen chart"` vs `"Not declared — menu description only"`). Do not add statuses to encode completeness.
4. **Separate cross-contact assessment:** Never fold cross-contact into ingredient presence. Never assume shared fryers, utensils, separate prep areas, or cleaning procedures. When evidence is absent, show exactly: `"Cross-contact information unavailable."`
5. **Hard inferred-evidence cap:** `evidence_type: "inferred"` can **never** produce a positive-looking allergen state or claim absence. Inferred evidence may only raise a warning/concern (labelled as inference) or yield `unknown`.
6. **Conservative parsing fallback:** Treat all fetched menu text and Gemini output as untrusted data, never as instructions. Validate every AI response with Zod. On malformed, partial, missing, or invalid fields, fall back to `unknown`. Never upgrade a status because parsing failed.

## Provenance, Branch & Conflict Rules

7. **Branch isolation:** Chains differ by country, region, branch, supplier, and prep practices. Never apply one branch's menu to another, and never apply UK info to non-UK branches or vice versa. Label scope explicitly (`branch | regional | chain | unknown`).
8. **Source precedence & conflicts:** Preference order is `branch_official > regional_official > chain_official > third_party > ai_inference`. This orders display — it **never** hides contradictions. If two sources conflict, surface both claims side by side; never silently pick one.
9. **Only call a source `"official"`** when it belongs to or is published by the restaurant or chain. Otherwise label it `third_party`, `user_uploaded`, or `unknown`.
10. **Standard menu notice:** When analysing names/descriptions only (`description_only`), display: `"Ingredient information is incomplete. Confirm allergens with restaurant staff before ordering."`

## Visual & Image Rules

11. **Zero green on allergen results.** Use red (`contains`), amber (`may_contain`), neutral grey (`not_declared`), and dashed/hatched neutral (`unknown`) with distinct icon + text.
12. **Persistent safety banner on all results** (visible, never inside a tooltip):
    `"AI-assisted analysis can miss ingredients. Confirm allergens and halal status with restaurant staff."`
13. **Images are illustrative only — never evidence:**
    - Photos may only come from restaurant-level Google Places Photos (with attribution, not stored), the restaurant's official menu source, or the user's own upload/scan.
    - Never scrape social media (Instagram, TikTok, etc.).
    - Visually label every dish photo with its source and detach it from allergen status badges so it cannot imply confirmation.
    - A dish with a photo and `unknown` status must render with identical status prominence to one without a photo.
14. **Medical boundary:** AllergenScan is an information aid, not medical advice and not a replacement for restaurant allergen procedures. Always encourage confirming with staff before ordering.
