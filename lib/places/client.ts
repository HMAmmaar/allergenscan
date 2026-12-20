import type {
  PlacePhotoAttribution,
  PlacePhotoReference,
  RestaurantDetails,
  RestaurantSummary,
} from "@/types";

/**
 * Google Places API (New) server-side client.
 *
 * Cost & ToS guardrails (AGENTS.md §7):
 * - Search uses Pro-tier field mask ONLY (never rating, websiteUri, or reviews).
 * - Details uses Enterprise-tier field mask ONLY on the restaurant detail screen.
 * - Only `placeId` may be stored long-term; Places fields are never persisted.
 * - API key stays strictly server-side in `process.env.GOOGLE_PLACES_API_KEY`.
 */

const PLACES_API_BASE = "https://places.googleapis.com/v1";

export const SEARCH_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.primaryTypeDisplayName",
  "places.addressComponents",
].join(",");

export const DETAILS_FIELD_MASK = [
  "id",
  "displayName",
  "formattedAddress",
  "location",
  "primaryTypeDisplayName",
  "addressComponents",
  "websiteUri",
  "rating",
  "userRatingCount",
  "photos",
].join(",");

export const PLACE_ID_PATTERN = /^[A-Za-z0-9_-]{4,256}$/;
export const PHOTO_NAME_PATTERN =
  /^places\/[A-Za-z0-9_-]{4,256}\/photos\/[A-Za-z0-9_-]{4,512}$/;

const UK_POSTCODE_PATTERN =
  /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

export class PlacesApiError extends Error {
  readonly status: number;
  readonly code:
    | "MISSING_API_KEY"
    | "INVALID_REQUEST"
    | "UPSTREAM_ERROR"
    | "NOT_FOUND"
    | "TIMEOUT";

  constructor(
    message: string,
    status: number,
    code: PlacesApiError["code"],
  ) {
    super(message);
    this.name = "PlacesApiError";
    this.status = status;
    this.code = code;
  }
}

interface RawPlaceAddressComponent {
  readonly shortText?: string;
  readonly longText?: string;
  readonly types?: readonly string[];
}

interface RawPlacePhoto {
  readonly name?: string;
  readonly widthPx?: number;
  readonly heightPx?: number;
  readonly authorAttributions?: readonly {
    readonly displayName?: string;
    readonly uri?: string;
    readonly photoUri?: string;
  }[];
}

export interface RawGooglePlace {
  readonly id?: string;
  readonly displayName?: { readonly text?: string; readonly languageCode?: string };
  readonly formattedAddress?: string;
  readonly location?: { readonly latitude?: number; readonly longitude?: number };
  readonly primaryTypeDisplayName?: { readonly text?: string };
  readonly addressComponents?: readonly RawPlaceAddressComponent[];
  readonly websiteUri?: string;
  readonly rating?: number;
  readonly userRatingCount?: number;
  readonly photos?: readonly RawPlacePhoto[];
}

export function isUkPostcode(query: string): boolean {
  return UK_POSTCODE_PATTERN.test(query.trim());
}

export function extractCountryCode(
  components?: readonly RawPlaceAddressComponent[],
): string | null {
  if (!Array.isArray(components)) return null;
  const country = components.find((c) => c.types?.includes("country"));
  return country?.shortText?.trim().toUpperCase() ?? null;
}

export function haversineDistanceMetres(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function mapRawPlaceToSummary(
  place: RawGooglePlace,
  origin?: { latitude: number; longitude: number },
): RestaurantSummary | null {
  if (!place.id || !place.displayName?.text) {
    return null;
  }

  const lat = place.location?.latitude ?? null;
  const lng = place.location?.longitude ?? null;
  const distanceMetres =
    origin && lat !== null && lng !== null
      ? haversineDistanceMetres(origin.latitude, origin.longitude, lat, lng)
      : null;

  return {
    placeId: place.id,
    name: place.displayName.text,
    branchAddress: place.formattedAddress ?? "Address unavailable",
    countryCode: extractCountryCode(place.addressComponents),
    primaryTypeLabel: place.primaryTypeDisplayName?.text ?? null,
    distanceMetres,
    latitude: lat,
    longitude: lng,
    // Live Places results never fabricate menu, allergen, or halal claims.
    menuAvailability: "unknown",
    allergenSourceCompleteness: null,
    restaurantHalalStatus: null,
    isSampleData: false,
  };
}

export function mapRawPlaceToDetails(place: RawGooglePlace): RestaurantDetails | null {
  const summary = mapRawPlaceToSummary(place);
  if (!summary) {
    return null;
  }

  // Request at most 1 restaurant-level photo with required attribution, proxied server-side.
  const rawPhotos = Array.isArray(place.photos) ? place.photos.slice(0, 1) : [];
  const photos: PlacePhotoReference[] = rawPhotos
    .filter((p): p is RawPlacePhoto & { name: string } =>
      typeof p.name === "string" && PHOTO_NAME_PATTERN.test(p.name),
    )
    .map((p) => {
      const attributions: PlacePhotoAttribution[] = (p.authorAttributions ?? [])
        .filter((a) => typeof a.displayName === "string" && a.displayName.trim().length > 0)
        .map((a) => ({
          displayName: a.displayName!.trim(),
          uri: a.uri ?? null,
          photoUri: a.photoUri ?? null,
        }));

      return {
        name: p.name,
        widthPx: typeof p.widthPx === "number" && p.widthPx > 0 ? p.widthPx : 800,
        heightPx: typeof p.heightPx === "number" && p.heightPx > 0 ? p.heightPx : 450,
        authorAttributions:
          attributions.length > 0
            ? attributions
            : [{ displayName: "Google Maps contributor", uri: null, photoUri: null }],
        proxyUrl: `/api/places/photo?name=${encodeURIComponent(p.name)}`,
      };
    });

  return {
    ...summary,
    websiteUrl: place.websiteUri ?? null,
    menuUrl: null,
    rating: typeof place.rating === "number" ? place.rating : null,
    userRatingCount:
      typeof place.userRatingCount === "number" ? place.userRatingCount : null,
    photos,
    branchSource: null,
    halalAssessment: {
      status: "unknown",
      evidence: null,
      evidenceType: "unknown",
      claim: null,
    },
  };
}

function getPlacesApiKey(): string {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) {
    throw new PlacesApiError(
      "Google Places API key is not configured on the server.",
      503,
      "MISSING_API_KEY",
    );
  }
  return key;
}

async function fetchPlacesJson<T>(
  url: string,
  init: RequestInit,
  timeoutMs = 8000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });

    if (response.status === 404) {
      throw new PlacesApiError("Place not found.", 404, "NOT_FOUND");
    }

    if (!response.ok) {
      let detail = `Places API responded with HTTP ${response.status}.`;
      try {
        const errBody = (await response.json()) as {
          error?: { message?: string };
        };
        if (errBody.error?.message) {
          detail = errBody.error.message;
        }
      } catch {
        // Ignore JSON parse error on error body
      }
      throw new PlacesApiError(detail, response.status, "UPSTREAM_ERROR");
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof PlacesApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw new PlacesApiError(
        "Google Places request timed out. Try again.",
        504,
        "TIMEOUT",
      );
    }
    throw new PlacesApiError(
      "Unable to reach Google Places API.",
      502,
      "UPSTREAM_ERROR",
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function searchNearbyRestaurants(params: {
  latitude: number;
  longitude: number;
  radiusMetres?: number;
  maxResults?: number;
}): Promise<RestaurantSummary[]> {
  const apiKey = getPlacesApiKey();
  const radius = Math.min(Math.max(params.radiusMetres ?? 1500, 100), 10000);
  const maxResultCount = Math.min(Math.max(params.maxResults ?? 15, 1), 20);

  const data = await fetchPlacesJson<{ places?: RawGooglePlace[] }>(
    `${PLACES_API_BASE}/places:searchNearby`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": SEARCH_FIELD_MASK,
      },
      body: JSON.stringify({
        includedTypes: ["restaurant", "cafe", "bakery", "meal_takeaway"],
        maxResultCount,
        rankPreference: "DISTANCE",
        locationRestriction: {
          circle: {
            center: {
              latitude: params.latitude,
              longitude: params.longitude,
            },
            radius,
          },
        },
      }),
    },
  );

  const origin = { latitude: params.latitude, longitude: params.longitude };
  return (data.places ?? [])
    .map((p) => mapRawPlaceToSummary(p, origin))
    .filter((item): item is RestaurantSummary => item !== null);
}

export async function searchRestaurantsByText(params: {
  query: string;
  latitude?: number;
  longitude?: number;
  maxResults?: number;
}): Promise<RestaurantSummary[]> {
  const apiKey = getPlacesApiKey();
  const trimmed = params.query.trim();
  if (!trimmed) {
    throw new PlacesApiError("Search query is required.", 400, "INVALID_REQUEST");
  }

  // If the user enters a UK postcode, search for restaurants near that postcode.
  const effectiveQuery = isUkPostcode(trimmed)
    ? `restaurants near ${trimmed.toUpperCase()}`
    : trimmed;

  const body: Record<string, unknown> = {
    textQuery: effectiveQuery,
    includedType: "restaurant",
    maxResultCount: Math.min(Math.max(params.maxResults ?? 15, 1), 20),
    regionCode: "GB",
  };

  if (
    typeof params.latitude === "number" &&
    typeof params.longitude === "number"
  ) {
    body.locationBias = {
      circle: {
        center: {
          latitude: params.latitude,
          longitude: params.longitude,
        },
        radius: 5000,
      },
    };
  }

  const data = await fetchPlacesJson<{ places?: RawGooglePlace[] }>(
    `${PLACES_API_BASE}/places:searchText`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": SEARCH_FIELD_MASK,
      },
      body: JSON.stringify(body),
    },
  );

  const origin =
    typeof params.latitude === "number" && typeof params.longitude === "number"
      ? { latitude: params.latitude, longitude: params.longitude }
      : undefined;

  return (data.places ?? [])
    .map((p) => mapRawPlaceToSummary(p, origin))
    .filter((item): item is RestaurantSummary => item !== null);
}

export async function getPlaceDetails(
  placeId: string,
): Promise<RestaurantDetails | null> {
  if (!PLACE_ID_PATTERN.test(placeId)) {
    throw new PlacesApiError("Invalid place ID format.", 400, "INVALID_REQUEST");
  }
  const apiKey = getPlacesApiKey();

  const data = await fetchPlacesJson<RawGooglePlace>(
    `${PLACES_API_BASE}/places/${encodeURIComponent(placeId)}`,
    {
      method: "GET",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": DETAILS_FIELD_MASK,
      },
    },
  );

  return mapRawPlaceToDetails(data);
}

export async function fetchPlacePhotoMedia(
  photoName: string,
  maxWidthPx = 800,
): Promise<{ contentType: string; bytes: ArrayBuffer }> {
  if (!PHOTO_NAME_PATTERN.test(photoName)) {
    throw new PlacesApiError("Invalid photo resource name.", 400, "INVALID_REQUEST");
  }
  const apiKey = getPlacesApiKey();
  const clampedWidth = Math.min(Math.max(Math.round(maxWidthPx), 200), 1200);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(
      `${PLACES_API_BASE}/${photoName}/media?maxWidthPx=${clampedWidth}`,
      {
        method: "GET",
        headers: {
          "X-Goog-Api-Key": apiKey,
        },
        signal: controller.signal,
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw new PlacesApiError(
        `Photo request failed with HTTP ${response.status}.`,
        response.status,
        "UPSTREAM_ERROR",
      );
    }

    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    const bytes = await response.arrayBuffer();
    return { contentType, bytes };
  } catch (err) {
    if (err instanceof PlacesApiError) {
      throw err;
    }
    throw new PlacesApiError(
      "Unable to load restaurant photo.",
      502,
      "UPSTREAM_ERROR",
    );
  } finally {
    clearTimeout(timer);
  }
}
