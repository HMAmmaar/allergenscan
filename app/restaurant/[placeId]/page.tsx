import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle } from "lucide-react";
import type { MenuAnalysisResult } from "@/types";
import { getSampleVenueByPlaceId } from "@/lib/mocks/sample-data";
import { getPlaceDetails, PlacesApiError } from "@/lib/places/client";
import { RestaurantDetailScreen } from "@/components/restaurants/RestaurantDetailScreen";

type RouteProps = {
  params: Promise<{ placeId: string }>;
};

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { placeId } = await params;
  const decoded = decodeURIComponent(placeId);

  const sample = getSampleVenueByPlaceId(decoded);
  if (sample) {
    return { title: sample.restaurant.name };
  }

  try {
    const live = await getPlaceDetails(decoded);
    return { title: live ? live.name : "Restaurant not found" };
  } catch {
    return { title: "Restaurant" };
  }
}

export default async function RestaurantDetailPage({ params }: RouteProps) {
  const { placeId } = await params;
  const decoded = decodeURIComponent(placeId);

  const sample = getSampleVenueByPlaceId(decoded);
  if (sample) {
    return (
      <RestaurantDetailScreen
        restaurant={sample.restaurant}
        analysis={sample.analysis}
      />
    );
  }

  let restaurant = null;
  let errorMessage: string | null = null;

  try {
    restaurant = await getPlaceDetails(decoded);
  } catch (err) {
    if (err instanceof PlacesApiError && err.code === "NOT_FOUND") {
      notFound();
    }
    errorMessage =
      err instanceof PlacesApiError
        ? err.message
        : "Unable to load restaurant details from Google Places.";
  }

  if (errorMessage) {
    return (
      <section
        role="alert"
        className="space-y-3 rounded-[6px] border border-risk-border bg-risk-surface p-4 text-[13px] leading-[18px] text-risk-text"
      >
        <div className="flex items-start gap-2">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-risk-accent"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="text-[15px] font-semibold">
              Could not load restaurant details
            </h1>
            <p>{errorMessage}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[38px] items-center rounded-[6px] border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-subtle select-none"
          >
            Back to Nearby
          </Link>
          <Link
            href="/scan"
            className="inline-flex min-h-[38px] items-center rounded-[6px] bg-ink-primary px-3 text-[13px] font-medium text-surface hover:opacity-90 select-none"
          >
            Scan a menu instead
          </Link>
        </div>
      </section>
    );
  }

  if (!restaurant) {
    notFound();
  }

  const today = new Date().toISOString().slice(0, 10);
  const emptyAnalysis: MenuAnalysisResult = {
    analysisId: `live-${restaurant.placeId}`,
    restaurantName: restaurant.name,
    branchLabel: restaurant.branchAddress,
    source: {
      inputMethod: "url",
      sourceType: "unknown",
      scope: "branch",
      sourceLabel: "No menu analysed yet for this branch",
      sourceUrl: restaurant.websiteUrl,
      countryCode: restaurant.countryCode,
      accessedAt: today,
      sourceCompleteness: "none",
    },
    restaurantHalal: restaurant.halalAssessment,
    items: [],
    conflicts: [],
    warnings: [],
    modelUsed: null,
    analysedAt: today,
    hadParsingFallback: false,
    isSampleData: false,
  };

  return (
    <RestaurantDetailScreen
      restaurant={restaurant}
      analysis={emptyAnalysis}
    />
  );
}
