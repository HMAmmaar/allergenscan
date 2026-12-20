import { Info } from "lucide-react";
import { PERSISTENT_SAFETY_BANNER } from "@/types";

export function SafetyBanner() {
  return (
    <div
      role="note"
      className="flex items-start gap-2 rounded-[6px] border border-border-strong bg-surface px-3 py-2 text-[12px] leading-4 text-ink-primary"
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
