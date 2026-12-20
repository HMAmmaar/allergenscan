"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ChevronRight, Loader2, LocateFixed, Search } from "lucide-react";
import type { RestaurantSummary } from "@/types";
import { SOURCE_COMPLETENESS_LABELS } from "@/types";
import { formatDistance } from "@/lib/utils/format";
import { SampleDataBanner } from "@/components/common/SampleDataBanner";
import { RestaurantHalalBadge } from "@/components/halal/HalalStatusBadge";

interface PlacesSearchResponse {
  restaurants?: RestaurantSummary[];
  error?: string;
  code?: string;
}

export function NearbyScreen({
  restaurants: sampleRestaurants,
}: {
  restaurants: readonly RestaurantSummary[];
}) {
  const [query, setQuery] = useState("");
  const [liveResults, setLiveResults] = useState<RestaurantSummary[] | null>(
    null,
  );
  const [activeQueryLabel, setActiveQueryLabel] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  const runPlacesSearch = useCallback(
    async (url: string, label: string) => {
      const seq = ++requestSeqRef.current;
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch(url, { cache: "no-store" });
        const data = (await res.json()) as PlacesSearchResponse;
        if (seq !== requestSeqRef.current) return;

        if (!res.ok) {
          setErrorMessage(
            data.error ?? "Unable to search Google Places right now.",
          );
          setIsLoading(false);
          return;
        }

        setLiveResults(Array.isArray(data.restaurants) ? data.restaurants : []);
        setActiveQueryLabel(label);
      } catch {
        if (seq !== requestSeqRef.current) return;
        setErrorMessage(
          "Network error reaching restaurant search. Check your connection and try again.",
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setLiveResults(null);
      setActiveQueryLabel(null);
      setErrorMessage(null);
      return;
    }
    void runPlacesSearch(
      `/api/places?q=${encodeURIComponent(trimmed)}`,
      `Results for “${trimmed}”`,
    );
  };

  const handleUseLocation = () => {
    setErrorMessage(null);
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setErrorMessage(
        "Location access is unavailable in this browser. Search by restaurant name or postcode instead.",
      );
      return;
    }

    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        void runPlacesSearch(
          `/api/places?lat=${encodeURIComponent(latitude.toFixed(6))}&lng=${encodeURIComponent(longitude.toFixed(6))}`,
          "Restaurants near your location",
        );
      },
      (geoError) => {
        setIsLoading(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setErrorMessage(
            "Location permission was denied. Enter a UK postcode or restaurant name instead.",
          );
        } else {
          setErrorMessage(
            "Could not determine your location. Enter a UK postcode or restaurant name instead.",
          );
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const handleResetToSamples = () => {
    requestSeqRef.current += 1;
    setQuery("");
    setLiveResults(null);
    setActiveQueryLabel(null);
    setErrorMessage(null);
    setIsLoading(false);
  };

  const showingLive = liveResults !== null;
  const displayed = showingLive ? liveResults : sampleRestaurants;

  return (
    <div className="space-y-5">
      <section aria-labelledby="nearby-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h1
            id="nearby-heading"
            className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-ink-primary"
          >
            Nearby restaurants
          </h1>
          <span className="text-[12px] text-ink-secondary tabular-nums">
            {displayed.length} shown
          </span>
        </div>

        <form role="search" onSubmit={handleSubmit} className="space-y-2.5">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="restaurant-search" className="sr-only">
                Search restaurant name or UK postcode
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="restaurant-search"
                name="q"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name or postcode"
                autoComplete="off"
                className="h-11 w-full rounded-[6px] border border-border-strong bg-surface pr-3 pl-9 text-[14px] text-ink-primary placeholder:text-ink-muted max-sm:text-base focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ink-primary"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-[6px] bg-ink-primary px-3.5 text-[14px] font-medium text-surface transition-opacity duration-150 hover:opacity-90 disabled:opacity-60 select-none"
            >
              Search
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleUseLocation}
              disabled={isLoading}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] border border-border-strong bg-surface py-1.5 pr-3 pl-2.5 text-[13px] font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-subtle disabled:opacity-60 select-none"
            >
              <LocateFixed
                className="size-3.5 shrink-0 text-ink-secondary"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Use location</span>
            </button>

            {showingLive || query ? (
              <button
                type="button"
                onClick={handleResetToSamples}
                className="min-h-[36px] rounded-[6px] px-2 text-[13px] font-medium text-ink-secondary hover:text-ink-primary select-none"
              >
                {showingLive ? "Show sample venues" : "Clear"}
              </button>
            ) : null}
          </div>
        </form>

        {isLoading ? (
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-[13px] text-ink-secondary"
          >
            <Loader2
              className="size-3.5 shrink-0 animate-spin"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Searching Google Places…</span>
          </p>
        ) : null}

        {errorMessage ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-[6px] border border-risk-border bg-risk-surface px-3 py-2 text-[13px] leading-[18px] text-risk-text"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-risk-accent"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">{errorMessage}</span>
          </p>
        ) : null}

        {showingLive && activeQueryLabel ? (
          <p className="text-[12px] leading-4 text-ink-secondary">
            {activeQueryLabel} · Powered by Google Places. Menu and halal data
            require scanning or uploading a menu.
          </p>
        ) : !isLoading && !errorMessage ? (
          <SampleDataBanner />
        ) : null}
      </section>

      {displayed.length === 0 ? (
        <div className="border-t border-border py-10 text-center">
          <p className="text-[14px] font-medium text-ink-primary">
            No matching restaurants found
          </p>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Try another restaurant name or UK postcode, or scan a menu directly.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleResetToSamples}
              className="inline-flex min-h-[38px] items-center rounded-[6px] border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-subtle select-none"
            >
              Show sample venues
            </button>
            <Link
              href="/scan"
              className="inline-flex min-h-[38px] items-center rounded-[6px] bg-ink-primary px-3 text-[13px] font-medium text-surface hover:opacity-90 select-none"
            >
              Scan menu
            </Link>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {displayed.map((venue) => {
            const distanceLabel = formatDistance(venue.distanceMetres);
            return (
              <li key={venue.placeId}>
                <Link
                  href={`/restaurant/${encodeURIComponent(venue.placeId)}`}
                  className="flex min-h-[68px] items-start justify-between gap-3 py-4 transition-colors duration-150 hover:bg-canvas/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 break-words text-[15px] leading-[21px] font-medium text-ink-primary">
                        {venue.name}
                      </h2>
                      {distanceLabel ? (
                        <span className="mt-0.5 shrink-0 text-[12px] leading-4 text-ink-secondary tabular-nums">
                          {distanceLabel}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary break-words">
                      {venue.branchAddress}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {venue.primaryTypeLabel && !venue.isSampleData ? (
                        <span className="text-[12px] leading-4 text-ink-secondary">
                          {venue.primaryTypeLabel}
                        </span>
                      ) : null}

                      {venue.isSampleData ? (
                        venue.menuAvailability === "unavailable" ||
                        venue.allergenSourceCompleteness === "none" ? (
                          <span className="status-unknown-pattern inline-flex items-center rounded-[4px] border border-dashed border-unknown-border px-2 py-0.5 text-[12px] leading-4 font-medium text-unknown-text">
                            No menu data available
                          </span>
                        ) : venue.allergenSourceCompleteness ? (
                          <span className="text-[12px] leading-4 text-ink-secondary">
                            {SOURCE_COMPLETENESS_LABELS[venue.allergenSourceCompleteness]}
                          </span>
                        ) : null
                      ) : null}

                      {venue.restaurantHalalStatus &&
                      venue.restaurantHalalStatus !== "unknown" ? (
                        <RestaurantHalalBadge status={venue.restaurantHalalStatus} />
                      ) : null}
                    </div>
                  </div>

                  <ChevronRight
                    className="mt-0.5 size-4 shrink-0 text-ink-muted"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
