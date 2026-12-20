import { describe, expect, it } from "vitest";
import {
  DETAILS_FIELD_MASK,
  PHOTO_NAME_PATTERN,
  PLACE_ID_PATTERN,
  SEARCH_FIELD_MASK,
  extractCountryCode,
  haversineDistanceMetres,
  isUkPostcode,
  mapRawPlaceToDetails,
  mapRawPlaceToSummary,
} from "@/lib/places/client";

describe("Google Places API (New) client & field mask guardrails", () => {
  it("keeps SEARCH_FIELD_MASK strictly within Pro SKU (no Enterprise/Atmosphere fields)", () => {
    const fields = SEARCH_FIELD_MASK.split(",");
    expect(fields).toContain("places.id");
    expect(fields).toContain("places.displayName");
    expect(fields).toContain("places.formattedAddress");
    expect(fields).not.toContain("places.rating");
    expect(fields).not.toContain("places.userRatingCount");
    expect(fields).not.toContain("places.websiteUri");
    expect(fields).not.toContain("places.reviews");
    expect(fields).not.toContain("places.photos");
  });

  it("keeps DETAILS_FIELD_MASK free of Enterprise+Atmosphere reviews field", () => {
    const fields = DETAILS_FIELD_MASK.split(",");
    expect(fields).toContain("websiteUri");
    expect(fields).toContain("rating");
    expect(fields).toContain("photos");
    expect(fields).not.toContain("reviews");
    expect(fields).not.toContain("editorialSummary");
  });

  it("detects valid UK postcodes and rejects plain restaurant names", () => {
    expect(isUkPostcode("W1F 0SH")).toBe(true);
    expect(isUkPostcode("sw1a1aa")).toBe(true);
    expect(isUkPostcode("M1 1AE")).toBe(true);
    expect(isUkPostcode("Dishoom Soho")).toBe(false);
    expect(isUkPostcode("Nando's King's Cross")).toBe(false);
  });

  it("validates placeId and photo resource names against traversal/injection", () => {
    expect(PLACE_ID_PATTERN.test("ChIJj61dQgK6j4AR4GeTYWZsKWw")).toBe(true);
    expect(PLACE_ID_PATTERN.test("../etc/passwd")).toBe(false);
    expect(PLACE_ID_PATTERN.test("ChIJ?key=leak")).toBe(false);

    expect(
      PHOTO_NAME_PATTERN.test("places/ChIJ1234/photos/AUc7tX_abc-123"),
    ).toBe(true);
    expect(PHOTO_NAME_PATTERN.test("places/../photos/abc")).toBe(false);
    expect(PHOTO_NAME_PATTERN.test("https://evil.com/photo")).toBe(false);
  });

  it("maps raw Places summary honestly without fabricating ratings, menus, or halal claims", () => {
    const summary = mapRawPlaceToSummary(
      {
        id: "ChIJtest1234",
        displayName: { text: "Dishoom Carnaby" },
        formattedAddress: "22 Kingly St, Carnaby, London W1B 5QB, UK",
        location: { latitude: 51.5131, longitude: -0.1397 },
        primaryTypeDisplayName: { text: "Indian restaurant" },
        addressComponents: [
          { shortText: "GB", longText: "United Kingdom", types: ["country", "political"] },
        ],
      },
      { latitude: 51.5122, longitude: -0.1355 },
    );

    expect(summary).not.toBeNull();
    expect(summary?.countryCode).toBe("GB");
    expect(summary?.menuAvailability).toBe("unknown");
    expect(summary?.allergenSourceCompleteness).toBeNull();
    expect(summary?.restaurantHalalStatus).toBeNull();
    expect(summary?.isSampleData).toBe(false);
    expect(summary?.distanceMetres).toBeGreaterThan(200);
    expect(summary?.distanceMetres).toBeLessThan(500);
  });

  it("maps raw Place details with proxied photo URL, required attribution, and unknown halal status", () => {
    const details = mapRawPlaceToDetails({
      id: "ChIJtest1234",
      displayName: { text: "Dishoom Carnaby" },
      formattedAddress: "22 Kingly St, London",
      websiteUri: "https://www.dishoom.com/",
      rating: 4.7,
      userRatingCount: 5120,
      photos: [
        {
          name: "places/ChIJtest1234/photos/photo_abc123",
          widthPx: 1200,
          heightPx: 800,
          authorAttributions: [
            { displayName: "Jane Doe", uri: "https://maps.google.com/contrib/1" },
          ],
        },
        {
          name: "places/ChIJtest1234/photos/photo_second_ignored",
          widthPx: 1200,
          heightPx: 800,
        },
      ],
    });

    expect(details).not.toBeNull();
    expect(details?.photos).toHaveLength(1);
    expect(details?.photos[0]?.proxyUrl).toBe(
      "/api/places/photo?name=places%2FChIJtest1234%2Fphotos%2Fphoto_abc123",
    );
    expect(details?.photos[0]?.authorAttributions[0]?.displayName).toBe("Jane Doe");
    expect(details?.halalAssessment.status).toBe("unknown");
    expect(extractCountryCode(undefined)).toBeNull();
    expect(haversineDistanceMetres(51.5, -0.1, 51.5, -0.1)).toBe(0);
  });
});
