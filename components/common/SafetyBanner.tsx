import { Info } from "lucide-react";
import { PERSISTENT_SAFETY_BANNER } from "@/types";

export function SafetyBanner() {
  return (
    <div
      role="note"
      className="-mx-4 flex items-start gap-2 border-y border-border bg-canvas px-4 py-2.5 text-[12px] leading-4 text-ink-primary sm:-mx-6 sm:px-6"
    >
      <Info
        className="mt-0.5 size-3.5 shrink-0 text-ink-secondary"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <p className="min-w-0 break-words">{PERSISTENT_SAFETY_BANNER}</p>
    </div>
  );
}
