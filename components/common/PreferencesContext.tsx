"use client";

import { createContext, use, useCallback, useMemo, useState } from "react";
import type { AllergenId, HalalPreferences } from "@/types";
import { DEFAULT_HALAL_PREFERENCES } from "@/types";

// Milestone 2 in-memory UI state; Milestone 3 replaces backing store with Zod-validated localStorage.

interface PreferencesContextValue {
  selectedAllergens: readonly AllergenId[];
  halalPreferences: HalalPreferences;
  retainScannedImages: boolean;
  toggleAllergen: (allergenId: AllergenId) => void;
  clearAllergens: () => void;
  updateHalalPreference: <K extends keyof HalalPreferences>(
    key: K,
    value: HalalPreferences[K],
  ) => void;
  setRetainScannedImages: (value: boolean) => void;
  resetAllPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [selectedAllergens, setSelectedAllergens] = useState<AllergenId[]>([]);
  const [halalPreferences, setHalalPreferences] = useState<HalalPreferences>(
    DEFAULT_HALAL_PREFERENCES,
  );
  const [retainScannedImages, setRetainScannedImages] = useState(false);

  const toggleAllergen = useCallback((allergenId: AllergenId) => {
    setSelectedAllergens((prev) =>
      prev.includes(allergenId)
        ? prev.filter((id) => id !== allergenId)
        : [...prev, allergenId],
    );
  }, []);

  const clearAllergens = useCallback(() => {
    setSelectedAllergens([]);
  }, []);

  const updateHalalPreference = useCallback(
    <K extends keyof HalalPreferences>(key: K, value: HalalPreferences[K]) => {
      setHalalPreferences((prev) => ({
        ...prev,
        [key]: value,
        updatedAt: new Date().toISOString(),
      }));
    },
    [],
  );

  const resetAllPreferences = useCallback(() => {
    setSelectedAllergens([]);
    setHalalPreferences(DEFAULT_HALAL_PREFERENCES);
    setRetainScannedImages(false);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      selectedAllergens,
      halalPreferences,
      retainScannedImages,
      toggleAllergen,
      clearAllergens,
      updateHalalPreference,
      setRetainScannedImages,
      resetAllPreferences,
    }),
    [
      selectedAllergens,
      halalPreferences,
      retainScannedImages,
      toggleAllergen,
      clearAllergens,
      updateHalalPreference,
      resetAllPreferences,
    ],
  );

  return (
    <PreferencesContext value={value}>{children}</PreferencesContext>
  );
}

export function usePreferences(): PreferencesContextValue {
  const context = use(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return context;
}
