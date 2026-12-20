"use client";

interface AllergenCheckboxRowProps {
  id: string;
  name: string;
  label: string;
  examples: string;
  checked: boolean;
  onToggle: () => void;
}

export function AllergenCheckboxRow({
  id,
  name,
  label,
  examples,
  checked,
  onToggle,
}: AllergenCheckboxRowProps) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-[52px] cursor-pointer items-start gap-3 px-4 py-3 transition-colors duration-150 hover:bg-surface-subtle/60"
    >
      <span className="flex h-[21px] shrink-0 items-center">
        <span className="group inline-grid size-5 grid-cols-1 sm:size-4">
          <input
            id={id}
            name={name}
            type="checkbox"
            checked={checked}
            onChange={onToggle}
            className="col-start-1 row-start-1 appearance-none rounded-[4px] border border-border-strong bg-surface transition-colors duration-150 checked:border-ink-primary checked:bg-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-primary forced-colors:appearance-auto"
          />
          <svg
            viewBox="0 0 14 14"
            fill="none"
            className="pointer-events-none col-start-1 row-start-1 size-3.5 self-center justify-self-center stroke-surface sm:size-3"
            aria-hidden="true"
          >
            <path
              d="M3 7.5L5.8 10.3L11 3.7"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="opacity-0 group-has-checked:opacity-100"
            />
          </svg>
        </span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-[21px] font-medium text-ink-primary select-none">
          {label}
        </span>
        <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-secondary">
          {examples}
        </span>
      </span>
    </label>
  );
}

interface PreferenceToggleRowProps {
  id: string;
  name: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (nextValue: boolean) => void;
}

export function PreferenceToggleRow({
  id,
  name,
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: PreferenceToggleRowProps) {
  return (
    <div
      className={
        disabled
          ? "flex min-h-[56px] items-start justify-between gap-4 px-4 py-3 opacity-60"
          : "flex min-h-[56px] items-start justify-between gap-4 px-4 py-3"
      }
    >
      <label
        htmlFor={id}
        className={
          disabled ? "min-w-0 flex-1 cursor-not-allowed" : "min-w-0 flex-1 cursor-pointer"
        }
      >
        <span className="block text-[14px] leading-5 font-medium text-ink-primary select-none">
          {label}
        </span>
        <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-secondary">
          {description}
        </span>
      </label>

      <span className="flex h-6 shrink-0 items-center">
        <span className="group relative inline-flex w-11 shrink-0 rounded-full border border-border-strong bg-surface-subtle p-0.5 transition-colors duration-150 has-disabled:border-border has-disabled:bg-surface-subtle has-checked:not-has-disabled:border-ink-primary has-checked:not-has-disabled:bg-ink-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink-primary sm:w-9">
          <span
            className="aspect-square w-[calc(50%-0px)] rounded-full bg-surface transition-transform duration-150 group-has-checked:translate-x-full group-has-disabled:bg-border-strong"
            aria-hidden="true"
          />
          <input
            id={id}
            name={name}
            type="checkbox"
            role="switch"
            aria-checked={checked}
            checked={checked}
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked)}
            className="absolute inset-0 size-full cursor-pointer appearance-none focus:outline-none disabled:cursor-not-allowed"
          />
        </span>
      </span>
    </div>
  );
}
