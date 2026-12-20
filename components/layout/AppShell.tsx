import { TopHeader } from "@/components/navigation/TopHeader";
import { BottomNav } from "@/components/navigation/BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface sm:bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[6px] focus:bg-ink-primary focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-surface"
      >
        Skip to main content
      </a>
      <TopHeader />
      <main
        id="main-content"
        className="mx-auto min-h-[calc(100dvh-52px)] w-full max-w-[480px] bg-surface px-4 pt-5 pb-24 sm:max-w-[640px] sm:border-x sm:border-border sm:px-6"
      >
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
