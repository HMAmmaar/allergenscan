"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, ExternalLink, Search } from "lucide-react";
import type { MenuAnalysisResult, RestaurantDetails } from "@/types";
import {
  INCOMPLETE_MENU_NOTICE,
  SOURCE_COMPLETENESS_LABELS,
} from "@/types";
import {
  SOURCE_SCOPE_LABELS,
  SOURCE_TYPE_LABELS,
  formatDistance,
} from "@/lib/utils/format";
import { SampleDataBanner } from "@/components/common/SampleDataBanner";
import { SafetyBanner } from "@/components/common/SafetyBanner";
import { SourceConflictCallout } from "@/components/common/SourceConflictCallout";
import { RestaurantHalalPanel } from "@/components/halal/RestaurantHalalPanel";
import { DishListRow } from "@/components/menus/DishListRow";

export function RestaurantDetailScreen({
  restaurant,
  analysis,
}: {
  restaurant: RestaurantDetails;
  analysis: MenuAnalysisResult;
}) {
  const [dishQuery, setDishQuery] = useState("");
  const distanceLabel = formatDistance(restaurant.distanceMetres);

  const filteredItems = useMemo(() => {
    const trimmed = dishQuery.trim().toLowerCase();
    if (!trimmed) {
      return analysis.items;
    }
    return analysis.items.filter((item) => {
      return (
        item.name.toLowerCase().includes(trimmed) ||
        (item.description?.toLowerCase().includes(trimmed) ?? false) ||
        item.declaredIngredients.some((ing) => ing.toLowerCase().includes(trimmed))
      );
    });
  }, [analysis.items, dishQuery]);

  const photo = restaurant.photos[0] ?? null;

  return (
    <div className="space-y-5">
      <SafetyBanner />

      <section aria-labelledby="restaurant-title" className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1
            id="restaurant-title"
            className="min-w-0 break-words text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-ink-primary"
          >
            {restaurant.name}
          </h1>
          {distanceLabel ? (
            <span className="shrink-0 text-[12px] text-ink-secondary tabular-nums">
              {distanceLabel}
            </span>
          ) : null}
        </div>

        <p className="text-[14px] leading-5 text-ink-secondary break-words">
          {restaurant.branchAddress}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-secondary">
          {restaurant.primaryTypeLabel ? (
            <span>{restaurant.primaryTypeLabel}</span>
          ) : null}
          {restaurant.countryCode ? (
            <span className="font-mono text-[11px]">{restaurant.countryCode}</span>
          ) : null}
          {restaurant.rating !== null ? (
            <span className="tabular-nums">
              Rating {restaurant.rating.toFixed(1)}
              {restaurant.userRatingCount !== null
                ? ` (${restaurant.userRatingCount})`
                : ""}
            </span>
          ) : (
            <span>Rating unavailable</span>
          )}
          {restaurant.websiteUrl ? (
            <a
              href={restaurant.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-ink-primary underline underline-offset-2 hover:text-ink-secondary"
            >
              <span>Website</span>
              <ExternalLink className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </a>
          ) : null}
        </div>

        {restaurant.isSampleData ? <SampleDataBanner /> : null}
      </section>

      {/* Detached restaurant-level photo with required attribution (never evidence) */}
      {photo?.proxyUrl ? (
        <figure className="overflow-hidden rounded-[6px] border border-border bg-surface-subtle">
          <Image
            src={photo.proxyUrl}
            alt={`Illustrative venue image for ${restaurant.name}`}
            width={photo.widthPx}
            height={photo.heightPx}
            unoptimized
            className="h-auto w-full object-cover"
          />
          <figcaption className="border-t border-border px-3 py-1.5 text-[11px] leading-4 text-ink-secondary">
            Illustrative venue photo —{" "}
            {photo.authorAttributions.map((attr, idx) => (
              <span key={`${photo.name}-attr-${idx}`}>
                {idx > 0 ? ", " : ""}
                {attr.uri ? (
                  <a
                    href={attr.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-ink-primary"
                  >
                    {attr.displayName}
                  </a>
                ) : (
                  attr.displayName
                )}
              </span>
            ))}
          </figcaption>
        </figure>
      ) : null}

      {/* Surface source conflicts prominently without silently resolving */}
      {analysis.conflicts.map((conflict) => (
        <SourceConflictCallout key={conflict.id} conflict={conflict} />
      ))}

      {/* Menu & branch provenance — hairline key-value rows directly on page */}
      <section
        aria-labelledby="provenance-heading"
        className="border-t border-border pt-5"
      >
        <h2
          id="provenance-heading"
          className="text-[15px] leading-[22px] font-semibold tracking-[-0.01em] text-ink-primary"
        >
          Source &amp; branch details
        </h2>
        <dl className="mt-2 divide-y divide-border text-[13px] leading-[18px]">
          <div className="grid grid-cols-[minmax(0,112px)_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink-secondary">Scope</dt>
            <dd className="min-w-0 break-words text-ink-primary">
              {SOURCE_SCOPE_LABELS[analysis.source.scope]}
              {analysis.source.scope === "chain"
                ? " — branch substitutions may not appear"
                : ""}
            </dd>
          </div>
          <div className="grid grid-cols-[minmax(0,112px)_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink-secondary">Menu source</dt>
            <dd className="min-w-0 break-words text-ink-primary">
              {analysis.source.sourceLabel} ({SOURCE_TYPE_LABELS[analysis.source.sourceType]})
            </dd>
          </div>
          <div className="grid grid-cols-[minmax(0,112px)_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink-secondary">Allergen info</dt>
            <dd className="min-w-0 break-words text-ink-primary">
              {SOURCE_COMPLETENESS_LABELS[analysis.source.sourceCompleteness]}
            </dd>
          </div>
          <div className="grid grid-cols-[minmax(0,112px)_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink-secondary">Last checked</dt>
            <dd className="font-mono text-[11px] leading-4 text-ink-primary tabular-nums">
              {restaurant.branchSource?.lastCheckedAt ?? analysis.analysedAt}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 pt-2 sm:grid-cols-[minmax(0,112px)_minmax(0,1fr)] sm:gap-3">
            <dt className="text-ink-secondary">Place ID</dt>
            <dd className="min-w-0 font-mono text-[11px] leading-4 text-ink-secondary break-words">
              {restaurant.placeId}
            </dd>
          </div>
        </dl>
      </section>

      {/* Restaurant halal summary — strictly separate from allergen menu */}
      <RestaurantHalalPanel assessment={restaurant.halalAssessment} />

      {/* Description-only warning per AGENTS.md §8 */}
      {analysis.source.sourceCompleteness === "description_only" ? (
        <div
          role="note"
          className="flex items-start gap-2 rounded-[6px] border border-caution-border bg-caution-surface px-3 py-2.5 text-[13px] leading-[18px] text-caution-text"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-caution-accent"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="min-w-0 break-words">{INCOMPLETE_MENU_NOTICE}</p>
        </div>
      ) : null}

      {/* Menu items section */}
      <section
        aria-labelledby="menu-heading"
        className="space-y-3 border-t border-border pt-5"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="menu-heading"
            className="text-[15px] leading-[22px] font-semibold tracking-[-0.01em] text-ink-primary"
          >
            Menu items
          </h2>
          {analysis.items.length > 0 ? (
            <span className="text-[12px] text-ink-secondary tabular-nums">
              {filteredItems.length} of {analysis.items.length}
            </span>
          ) : null}
        </div>

        {analysis.items.length === 0 ? (
          <div className="status-unknown-pattern rounded-[6px] border border-dashed border-unknown-border px-4 py-6">
            <p className="text-[14px] font-medium text-ink-primary">
              No usable menu available for this branch
            </p>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">
              No allergen chart or reliable menu source was available. Do not
              assume any dish meets your dietary requirements.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/scan"
                className="inline-flex min-h-[38px] items-center rounded-[6px] bg-ink-primary px-3 text-[13px] font-medium text-surface hover:opacity-90 select-none"
              >
                Scan or upload a menu
              </Link>
              {restaurant.websiteUrl ? (
                <a
                  href={restaurant.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-[6px] border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-subtle select-none"
                >
                  <span>Visit website</span>
                  <ExternalLink className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <label htmlFor="dish-filter" className="sr-only">
                Filter dishes or ingredients
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="dish-filter"
                name="dishFilter"
                type="search"
                value={dishQuery}
                onChange={(event) => setDishQuery(event.target.value)}
                placeholder="Filter dishes or ingredients"
                className="h-10 w-full rounded-[6px] border border-border-strong bg-surface pr-3 pl-9 text-[14px] text-ink-primary placeholder:text-ink-muted max-sm:text-base focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ink-primary"
              />
            </div>

            {filteredItems.length === 0 ? (
              <p className="border-t border-border py-6 text-center text-[13px] text-ink-secondary">
                No dishes match “{dishQuery}”.
              </p>
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {filteredItems.map((item) => (
                  <DishListRow
                    key={item.id}
                    item={item}
                    restaurantHalal={restaurant.halalAssessment}
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
