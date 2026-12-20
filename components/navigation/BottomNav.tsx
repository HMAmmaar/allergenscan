"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListChecks, MapPin, ScanLine } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Nearby",
    icon: MapPin,
    matches: (path: string) =>
      path === "/" || path.startsWith("/nearby") || path.startsWith("/restaurant"),
  },
  {
    href: "/scan",
    label: "Scan Menu",
    icon: ScanLine,
    matches: (path: string) => path.startsWith("/scan"),
  },
  {
    href: "/allergies",
    label: "My Allergies",
    icon: ListChecks,
    matches: (path: string) => path.startsWith("/allergies"),
  },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid w-full max-w-[480px] grid-cols-3 sm:max-w-[640px]">
        {NAV_ITEMS.map((item) => {
          const isActive = item.matches(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-2 text-[12px] leading-4 font-medium transition-colors duration-150 select-none",
                isActive
                  ? "text-ink-primary"
                  : "text-ink-secondary hover:text-ink-primary",
              )}
            >
              <span
                className={cn(
                  "absolute inset-x-4 top-0 h-[2px] transition-colors duration-150",
                  isActive ? "bg-ink-primary" : "bg-transparent",
                )}
                aria-hidden="true"
              />
              <Icon className="size-[19px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
