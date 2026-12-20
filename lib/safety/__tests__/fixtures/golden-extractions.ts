/**
 * Golden fixtures representing 6 real-world messy AI menu extractions
 * (garbled PDF, blurry photo OCR, truncated JSON, hallucinated "safe"/"halal_verified"
 * inferred fields, markdown-fenced partial JSON, and empty/unreadable output).
 *
 * The deterministic safety pipeline must handle every fixture without throwing
 * and without upgrading ANY status.
 */

export interface GoldenFixture {
  readonly id: string;
  readonly description: string;
  readonly rawOutput: unknown;
  readonly inputMethod: "url" | "pdf" | "image" | "camera";
  readonly sourceType: "official" | "third_party" | "user_uploaded" | "unknown";
}

export const GOLDEN_EXTRACTION_FIXTURES: readonly GoldenFixture[] = [
  {
    id: "garbled-pdf-allergen-matrix",
    description:
      "Messy PDF table extraction with alias allergen names, invalid status 'safe', and missing halal block",
    inputMethod: "pdf",
    sourceType: "official",
    rawOutput: JSON.stringify({
      restaurant: { name: "High Street Grill", branch: "Paddington", source_type: "official", country_code: "GB" },
      source_completeness: "full_allergen_matrix",
      menu_items: [
        {
          name: "Grilled Lamb Kofta",
          description: "Spiced minced lamb skewer",
          ingredients: ["Lamb", "Onion", "Parsley", "Wheat rusk"],
          allergens: [
            { allergen: "wheat", status: "contains", evidence: "PDF column G marked X", evidence_type: "explicit" },
            { allergen: "peanuts", status: "safe", evidence: "Not checked", evidence_type: "inferred" },
            { allergen: "unknown_allergen_xyz", status: "contains", evidence: "OCR noise", evidence_type: "explicit" },
          ],
          cross_contact: { status: "explicit_risk", evidence: "Shared grill with sesame", evidence_type: "explicit", affected_allergens: ["sesame"] },
          // Missing halal object completely
        },
      ],
    }),
  },
  {
    id: "blurry-camera-photo-ocr",
    description:
      "Blurry blackboard photo where AI tries to infer halal_verified and not_declared from dish names",
    inputMethod: "camera",
    sourceType: "user_uploaded",
    rawOutput: JSON.stringify({
      restaurant: { name: "Corner Cafe", branch: null, source_type: "official" },
      source_completeness: "description_only",
      restaurant_halal: {
        status: "fully_halal_verified",
        evidence: "Looks like a Middle Eastern cafe name",
        evidence_type: "inferred",
      },
      menu_items: [
        {
          name: "Chkn Wrp (blurry)",
          description: "Grilled chkn, salad, sauce",
          allergens: [
            { allergen: "peanuts", status: "not_declared", evidence: "No peanuts seen in title", evidence_type: "inferred" },
            { allergen: "milk", status: "may_contain", evidence: "Sauce may contain yoghurt", evidence_type: "inferred" },
          ],
          halal: {
            status: "halal_verified",
            evidence: "Chicken wrap in cafe",
            evidence_type: "inferred",
          },
        },
      ],
    }),
  },
  {
    id: "truncated-mid-object-json",
    description: "Server timeout or token cap truncated the Gemini JSON mid-response",
    inputMethod: "url",
    sourceType: "third_party",
    rawOutput: `{"restaurant":{"name":"Canal Bistro"},"source_completeness":"ingredient_list","menu_items":[{"name":"Tomato Soup","allergens":[{"allergen":"celery","status":"cont`,
  },
  {
    id: "markdown-fenced-hallucinated-cert",
    description: "Markdown-fenced JSON claiming halal_verified without certifying body or formal cert",
    inputMethod: "image",
    sourceType: "user_uploaded",
    rawOutput: "```json\n" + JSON.stringify({
      restaurant: { name: "Spice House", branch: "Ealing" },
      source_completeness: "description_only",
      menu_items: [
        {
          name: "Lamb Biryani",
          allergens: [
            { allergen: "dairy", status: "contains", evidence: "Contains ghee", evidence_type: "explicit" },
          ],
          halal: {
            status: "halal_verified",
            evidence: "Menu has a small crescent symbol",
            evidence_type: "explicit",
            verification_level: "restaurant_statement",
            certifying_body: null,
          },
        },
      ],
    }) + "\n```",
  },
  {
    id: "malformed-items-array-and-nulls",
    description: "Partial object with null items, missing dish names, and invalid completeness enum",
    inputMethod: "pdf",
    sourceType: "unknown",
    rawOutput: {
      restaurant: null,
      source_completeness: "guaranteed_complete",
      menu_items: [
        null,
        { description: "Missing name should be skipped" },
        {
          name: "House Salad",
          allergens: "none",
          halal: { status: "100_percent_halal", evidence_type: "explicit" },
        },
      ],
    },
  },
  {
    id: "completely-empty-unreadable",
    description: "Blank or non-JSON prose apology returned when a photo is unreadable",
    inputMethod: "camera",
    sourceType: "user_uploaded",
    rawOutput: "Sorry, the image is too dark to read any menu items.",
  },
] as const;
