import type { SourceCompleteness } from "./allergen";
import type { RestaurantHalalAssessment } from "./halal";

/**
 * Restaurant, branch, source provenance, and photo attribution types.
 *
 * Google Places ToS note: Only `placeId` may be stored long-term. Other Places
 * fields (name, address, rating, photos) must not be persisted beyond allowed caching.
 */

export const SOURCE_TYPES = [
  "official",
  "third_party",
  "user_uploaded",
  "unknown",
] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export const SOURCE_SCOPES = ["branch", "regional", "chain", "unknown"] as const;

export type SourceScope = (typeof SOURCE_SCOPES)[number];

/**
 * Preference ordering only — higher tier NEVER permits silently hiding a
 * contradiction from a lower-tier or branch-level source.
 */
export const SOURCE_PRECEDENCE_TIERS = [
  "branch_official",
  "regional_official",
  "chain_official",
  "third_party",
  "ai_inference",
] as const;

export type SourcePrecedenceTier = (typeof SOURCE_PRECEDENCE_TIERS)[number];

export interface PlacePhotoAttribution {
  readonly displayName: string;
  readonly uri: string | null;
  readonly photoUri: string | null;
}

/**
 * Restaurant-level Google Places photo reference (fetched via field mask on the
 * restaurant detail screen only, never persisted). Illustrative only.
 */
export interface PlacePhotoReference {
  readonly name: string;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly authorAttributions: readonly PlacePhotoAttribution[];
  readonly proxyUrl?: string;
}

/**
 * Dish photos are strictly illustrative and never evidence of allergen or halal status.
 * Allowed sources in V1: official menu source or the user's own upload/scan.
 */
export interface DishPhoto {
  readonly url: string;
  readonly alt: string;
  readonly sourceType: "official_menu" | "user_uploaded";
  /** Displayed visibly on the dish photo, e.g. "Source: Official menu · Illustrative only". */
  readonly sourceLabel: string;
}

export type MenuAvailabilityStatus =
  | "available"
  | "partial"
  | "unavailable"
  | "unknown";

export interface BranchSourceMetadata {
  readonly sourceType: SourceType;
  readonly scope: SourceScope;
  readonly precedenceTier: SourcePrecedenceTier;
  readonly sourceLabel: string;
  readonly sourceUrl: string | null;
  readonly countryCode: string | null;
  readonly lastCheckedAt: string | null;
  readonly uncertaintyNote: string | null;
}

export interface RestaurantSummary {
  readonly placeId: string;
  readonly name: string;
  readonly branchAddress: string;
  readonly countryCode: string | null;
  readonly primaryTypeLabel: string | null;
  readonly distanceMetres: number | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  /** Optional evidence-backed indicators; omit when unavailable. */
  readonly menuAvailability: MenuAvailabilityStatus;
  readonly allergenSourceCompleteness: SourceCompleteness | null;
  readonly restaurantHalalStatus: RestaurantHalalAssessment["status"] | null;
  readonly isSampleData?: boolean;
}

export interface RestaurantDetails extends RestaurantSummary {
  readonly websiteUrl: string | null;
  readonly menuUrl: string | null;
  readonly rating: number | null;
  readonly userRatingCount: number | null;
  readonly photos: readonly PlacePhotoReference[];
  readonly branchSource: BranchSourceMetadata | null;
  readonly halalAssessment: RestaurantHalalAssessment;
}
