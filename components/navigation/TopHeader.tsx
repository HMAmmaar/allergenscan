"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Settings } from "lucide-react";

export function TopHeader() {
  const pathname = usePathname();
  const isRestaurantRoute = pathname.startsWith("/restaurant");
  const isSettingsRoute = pathname === "/settings";
  const isSubRoute = isRestaurantRoute || isSettingsRoute;

  const subTitle = isSettingsRoute ? "Settings" : "Restaurant";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-canvas">
      <div className="mx-auto flex h-[52px] w-full max-w-[480px] items-center justify-between gap-3 px-4 sm:max-w-[640px] sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {isSubRoute ? (
            <>
              <Link
                href="/"
                className="relative -ml-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[6px] px-2 text-[14px] font-medium text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
              >
                <span
                  className="absolute top-1/2 left-1/2 size-[max(100%,3rem)] -translate-x-1/2 -translate-y-1/2 pointer-fine:hidden"
                  aria-hidden="true"
                />
                <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="select-none">Nearby</span>
              </Link>
              <span className="text-border-strong" aria-hidden="true">
                /
              </span>
              <span className="min-w-0 truncate text-[14px] font-medium text-ink-primary">
                {subTitle}
              </span>
            </>
          ) : (
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center text-[15px] font-semibold tracking-[-0.015em] text-ink-primary select-none"
            >
              AllergenScan
            </Link>
          )}
        </div>

        {!isSettingsRoute ? (
          <Link
            href="/settings"
            aria-label="Settings"
            className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-[6px] text-ink-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-ink-primary"
          >
            <span
              className="absolute top-1/2 left-1/2 size-[max(100%,3rem)] -translate-x-1/2 -translate-y-1/2 pointer-fine:hidden"
              aria-hidden="true"
            />
            <Settings className="size-[19px]" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        ) : (
          <span className="size-10 shrink-0" aria-hidden="true" />
        )}
      </div>
    </header>
  );
}
