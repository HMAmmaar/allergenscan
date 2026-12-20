"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, LocateFixed, Search } from "lucide-react";
import type { RestaurantSummary } from "@/types";
import { SOURCE_COMPLETENESS_LABELS } from "@/types";
import { formatDistance } from "@/lib/utils/format";
import { SampleDataBanner } from "@/components/common/SampleDataBanner";
import { RestaurantHalalBadge } from "@/components/halal/HalalStatusBadge";

export function NearbyScreen({
  restaurants,
}: {
  restaurants: readonly RestaurantSummary[];
}) {
  const [query, setQuery] = useState("");
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return restaurants;
    }
    return restaurants.filter((venue) => {
      return (
        venue.name.toLowerCase().includes(trimmed) ||
        venue.branchAddress.toLowerCase().includes(trimmed) ||
        (venue.primaryTypeLabel?.toLowerCase().includes(trimmed) ?? false)
      );
    });
  }, [query, restaurants]);

  return (
    <div className="space-y-4">
      <SampleDataBanner />

      <section aria-labelledby="nearby-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h1
            id="nearby-heading"
            className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-ink-primary"
          >
            Nearby restaurants
          </h1>
          <span className="font-mono text-[11px] text-ink-secondary tabular-nums">
            {filtered.length} shown
          </span>
        </div>

        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="space-y-2"
        >
          <div className="relative">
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setLocationNotice(
                  "Live GPS and Google Places discovery connect in Milestone 4. Showing sample London venues below.",
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] border border-border-strong bg-surface py-1.5 pr-3 pl-2.5 text-[13px] font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-subtle select-none"
            >
              <LocateFixed className="size-3.5 shrink-0 text-ink-secondary" strokeWidth={1.75} aria-hidden="true" />
              <span>Use location</span>
            </button>

            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="min-h-[38px] rounded-[6px] px-2 text-[13px] font-medium text-ink-secondary hover:text-ink-primary select-none"
              >
                Clear search
              </button>
            ) : null}
          </div>
        </form>

        {locationNotice ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-[6px] border border-border bg-surface-subtle px-3 py-2 text-[12px] leading-4 text-ink-secondary"
          >
            {locationNotice}
          </p>
        ) : null}
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-[8px] border border-border bg-surface px-4 py-8 text-center">
          <p className="text-[14px] font-medium text-ink-primary">
            No matching sample restaurants
          </p>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Try another name or postcode, or scan a menu directly.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setQuery("")}
              className="inline-flex min-h-[38px] items-center rounded-[6px] border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-subtle select-none"
            >
              Clear search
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
        <ul className="divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-surface">
          {filtered.map((venue) => {
            const distanceLabel = formatDistance(venue.distanceMetres);
            return (
              <li key={venue.placeId}>
                <Link
                  href={`/restaurant/${encodeURIComponent(venue.placeId)}`}
                  className="flex min-h-[68px] items-start justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-surface-subtle/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 break-words text-[15px] leading-[21px] font-medium text-ink-primary">
                        {venue.name}
                      </h2>
                      {distanceLabel ? (
                        <span className="mt-0.5 shrink-0 font-mono text-[11px] leading-4 text-ink-secondary tabular-nums">
                          {distanceLabel}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary break-words">
                      {venue.branchAddress}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {venue.menuAvailability === "unavailable" ||
                      venue.allergenSourceCompleteness === "none" ? (
                        <span className="status-unknown-pattern inline-flex items-center rounded-[4px] border border-dashed border-unknown-border px-2 py-0.5 text-[12px] leading-4 font-medium text-unknown-text">
                          No menu data available
                        </span>
                      ) : venue.allergenSourceCompleteness ? (
                        <span className="inline-flex items-center rounded-[4px] border border-neutral-status-border bg-neutral-status-surface px-2 py-0.5 text-[12px] leading-4 font-medium text-neutral-status-text">
                          Source: {SOURCE_COMPLETENESS_LABELS[venue.allergenSourceCompleteness]}
                        </span>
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
