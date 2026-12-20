"use client";

import { useState } from "react";
import { usePreferences } from "@/components/common/PreferencesContext";
import { PreferenceToggleRow } from "@/components/common/FormControls";

export function SettingsScreen() {
  const {
    halalPreferences,
    retainScannedImages,
    updateHalalPreference,
    setRetainScannedImages,
    resetAllPreferences,
  } = usePreferences();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const subDisabled = !halalPreferences.enabled;

  const notify = (message: string) => {
    setFeedback(message);
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="settings-heading" className="space-y-1">
        <h1
          id="settings-heading"
          className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-ink-primary"
        >
          Settings
        </h1>
        <p className="text-[14px] leading-5 text-ink-secondary">
          Configure halal criteria, privacy details, and local data controls.
        </p>
      </section>

      {feedback ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-[6px] border border-ui-success-border bg-ui-success-surface px-3 py-2 text-[12px] leading-4 font-medium text-ui-success"
        >
          {feedback}
        </p>
      ) : null}

      {/* Halal preferences — separate from allergens, 8 granular toggles */}
      <section aria-labelledby="halal-prefs-heading" className="space-y-2.5">
        <div>
          <h2
            id="halal-prefs-heading"
            className="text-[15px] leading-[22px] font-semibold tracking-[-0.01em] text-ink-primary"
          >
            Halal preferences
          </h2>
          <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary">
            Halal assessments are always shown separately from allergens. Choose
            the standards you follow.
          </p>
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-surface">
          <PreferenceToggleRow
            id="halal-enabled"
            name="halalEnabled"
            label="Apply halal preference checks"
            description="Highlight halal concerns, certification gaps, and ingredient flags alongside separate allergen results."
            checked={halalPreferences.enabled}
            onChange={(value) => {
              updateHalalPreference("enabled", value);
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-require-cert"
            name="requireRecognisedCertification"
            label="Require recognised certification"
            description="Flag venues and dishes that lack formal third-party halal certification (e.g. self-declarations alone)."
            checked={halalPreferences.requireRecognisedCertification}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference("requireRecognisedCertification", value);
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-accept-meat-confirmation"
            name="acceptHalalMeatConfirmation"
            label="Accept confirmation that meat is halal"
            description="Allow restaurant statements confirming halal-sourced meat without requiring a full-kitchen certificate."
            checked={halalPreferences.acceptHalalMeatConfirmation}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference("acceptHalalMeatConfirmation", value);
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-accept-ingredients"
            name="acceptHalalIngredientsWithoutCertification"
            label="Accept halal ingredients without formal certification"
            description="Accept dishes whose published ingredients contain no flagged items even when not formally certified."
            checked={halalPreferences.acceptHalalIngredientsWithoutCertification}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference(
                "acceptHalalIngredientsWithoutCertification",
                value,
              );
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-prefer-fully"
            name="preferFullyHalalRestaurants"
            label="Prefer fully halal restaurants"
            description="Warn when a venue is partially halal or serves alcohol alongside halal-sourced dishes."
            checked={halalPreferences.preferFullyHalalRestaurants}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference("preferFullyHalalRestaurants", value);
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-exclude-pork"
            name="excludePorkOrPorkDerived"
            label="Exclude pork and pork-derived ingredients"
            description="Flag pork meat, bacon, lard, broth, and pork-derived additives when declared or inferred."
            checked={halalPreferences.excludePorkOrPorkDerived}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference("excludePorkOrPorkDerived", value);
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-exclude-alcohol"
            name="excludeAlcoholOrAlcoholContaining"
            label="Exclude alcohol and alcohol-containing ingredients"
            description="Flag wine, beer, spirits, mirin, liqueur, and cooking reductions containing alcohol."
            checked={halalPreferences.excludeAlcoholOrAlcoholContaining}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference("excludeAlcoholOrAlcoholContaining", value);
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-flag-gelatin"
            name="flagGelatin"
            label="Flag gelatin"
            description="Highlight desserts, glazes, and capsules where gelatin origin is non-halal or unknown."
            checked={halalPreferences.flagGelatin}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference("flagGelatin", value);
              notify("Preferences updated for this session.");
            }}
          />
          <PreferenceToggleRow
            id="halal-flag-animal-fats"
            name="flagAnimalDerivedFatsAndIngredients"
            label="Flag animal-derived fats and ingredients"
            description="Highlight lard, tallow, animal shortening, and cheeses with unverified rennet or enzymes."
            checked={halalPreferences.flagAnimalDerivedFatsAndIngredients}
            disabled={subDisabled}
            onChange={(value) => {
              updateHalalPreference("flagAnimalDerivedFatsAndIngredients", value);
              notify("Preferences updated for this session.");
            }}
          />
        </div>
      </section>

      {/* Data & privacy */}
      <section aria-labelledby="privacy-heading" className="space-y-2.5">
        <h2
          id="privacy-heading"
          className="text-[15px] leading-[22px] font-semibold tracking-[-0.01em] text-ink-primary"
        >
          Data &amp; privacy
        </h2>
        <div className="overflow-hidden rounded-[8px] border border-border bg-surface">
          <dl className="divide-y divide-border px-4 text-[13px] leading-[18px]">
            <div className="py-3">
              <dt className="font-medium text-ink-primary">Stored locally</dt>
              <dd className="mt-0.5 text-ink-secondary">
                Allergen selections, halal preferences, and optional saved place
                IDs only. No account or backend database is used.
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-medium text-ink-primary">
                Sent to Google Places API
              </dt>
              <dd className="mt-0.5 text-ink-secondary">
                Only search text or coordinates when you look up venues (wiring
                in Milestone 4). Places details are not stored long-term.
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-medium text-ink-primary">
                Sent to Google Gemini API
              </dt>
              <dd className="mt-0.5 text-ink-secondary">
                Only menu URLs, PDFs, or images you actively submit for analysis
                (wiring in Milestone 5).
              </dd>
            </div>
          </dl>
          <div className="border-t border-border">
            <PreferenceToggleRow
              id="retain-images"
              name="retainScannedImages"
              label="Keep scanned menu images on this device"
              description="Off by default. Images are only kept transiently during upload unless you opt in."
              checked={retainScannedImages}
              onChange={(value) => {
                setRetainScannedImages(value);
                notify("Image preference updated for this session.");
              }}
            />
          </div>
        </div>
      </section>

      {/* Clear local data */}
      <section aria-labelledby="clear-data-heading" className="space-y-2.5">
        <h2
          id="clear-data-heading"
          className="text-[15px] leading-[22px] font-semibold tracking-[-0.01em] text-ink-primary"
        >
          Reset data
        </h2>
        <div className="rounded-[8px] border border-border bg-surface p-4">
          {!confirmClearOpen ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 flex-1 text-[13px] leading-[18px] text-ink-secondary">
                Clear all selected allergens, halal settings, and saved data
                from this device.
              </p>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="min-h-[38px] shrink-0 rounded-[6px] border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-subtle select-none"
              >
                Clear local data
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[13px] leading-[18px] font-medium text-ink-primary">
                Reset all local allergens, halal settings, and saved data?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="min-h-[38px] rounded-[6px] border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-subtle select-none"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetAllPreferences();
                    setConfirmClearOpen(false);
                    notify("Local data cleared.");
                  }}
                  className="min-h-[38px] rounded-[6px] bg-risk-accent px-3 text-[13px] font-medium text-surface hover:opacity-90 select-none"
                >
                  Confirm clear
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* About */}
      <section aria-labelledby="about-heading" className="border-t border-border pt-4 text-[12px] leading-[18px] text-ink-secondary">
        <h2 id="about-heading" className="sr-only">
          About AllergenScan
        </h2>
        <p className="font-mono text-[11px] text-ink-secondary">
          AllergenScan v0.1.0 · Milestone 2 static UI
        </p>
        <p className="mt-1">
          AllergenScan is an information aid, not medical advice and not a
          replacement for a restaurant&apos;s allergen procedures. Always confirm
          allergens and halal status with staff before ordering.
        </p>
      </section>
    </div>
  );
}
