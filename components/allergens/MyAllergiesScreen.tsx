"use client";

import { useState } from "react";
import { UK_EU_ALLERGENS } from "@/types";
import { usePreferences } from "@/components/common/PreferencesContext";
import { AllergenCheckboxRow } from "@/components/common/FormControls";

export function MyAllergiesScreen() {
  const { selectedAllergens, toggleAllergen, clearAllergens } = usePreferences();
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleToggle = (id: (typeof UK_EU_ALLERGENS)[number]["id"]) => {
    toggleAllergen(id);
    setFeedback("Allergen list updated for this session.");
  };

  const handleClear = () => {
    clearAllergens();
    setFeedback("All allergens cleared.");
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby="allergies-heading" className="space-y-1.5">
        <h1
          id="allergies-heading"
          className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-ink-primary"
        >
          My allergies
        </h1>
        <p className="text-[14px] leading-5 text-ink-secondary">
          Selected UK/EU major allergens are highlighted first on menu items.{" "}
          <span className="font-medium text-ink-primary">Not declared</span>{" "}
          never means allergen-free — always confirm with staff before ordering.
        </p>
      </section>

      <div className="flex items-center justify-between gap-3 border-y border-border py-2.5 text-[13px]">
        <span className="font-mono text-[12px] text-ink-secondary tabular-nums">
          {selectedAllergens.length} of {UK_EU_ALLERGENS.length} selected
        </span>

        {selectedAllergens.length > 0 ? (
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[34px] rounded-[6px] px-2 text-[13px] font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary select-none"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {/* Non-safety UI confirmation only (permitted deep green token per DESIGN.md) */}
      {feedback ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-[6px] border border-ui-success-border bg-ui-success-surface px-3 py-2 text-[12px] leading-4 font-medium text-ui-success"
        >
          {feedback}
        </p>
      ) : null}

      <ul className="divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-surface">
        {UK_EU_ALLERGENS.map((allergen) => (
          <li key={allergen.id}>
            <AllergenCheckboxRow
              id={`allergen-${allergen.id}`}
              name={`allergen-${allergen.id}`}
              label={allergen.label}
              examples={allergen.examples}
              checked={selectedAllergens.includes(allergen.id)}
              onToggle={() => handleToggle(allergen.id)}
            />
          </li>
        ))}
      </ul>

      <p className="text-[12px] leading-4 text-ink-secondary">
        Milestone 2 preview: selections stay in memory for this session. Local
        device persistence (localStorage) is added in Milestone 3.
      </p>
    </div>
  );
}
