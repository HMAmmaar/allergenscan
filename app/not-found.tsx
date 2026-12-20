import Link from "next/link";

export default function NotFound() {
  return (
    <section className="rounded-[8px] border border-border bg-surface px-4 py-8 text-center">
      <p className="font-mono text-[11px] text-ink-secondary">404</p>
      <h1 className="mt-1 text-[18px] font-semibold tracking-[-0.015em] text-ink-primary">
        Page not found
      </h1>
      <p className="mt-1 text-[13px] text-ink-secondary">
        This restaurant record or page does not exist.
      </p>
      <Link
        href="/"
        className="mt-4 inline-flex min-h-[38px] items-center rounded-[6px] bg-ink-primary px-3 text-[13px] font-medium text-surface hover:opacity-90 select-none"
      >
        Back to Nearby
      </Link>
    </section>
  );
}
