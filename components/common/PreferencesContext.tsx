"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AllergenId, HalalPreferences, UserAllergenProfile } from "@/types";
import { DEFAULT_HALAL_PREFERENCES } from "@/types";
import {
  clearAllLocalData,
  loadLocalPreferences,
  loadRetainScannedImages,
  saveHalalPreferences,
  saveRetainScannedImages,
  saveSelectedAllergens,
} from "@/lib/storage/preferences";

interface PreferencesContextValue {
  allergenProfile: UserAllergenProfile;
  selectedAllergens: readonly AllergenId[];
  halalPreferences: HalalPreferences;
  retainScannedImages: boolean;
  isHydrated: boolean;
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
  const [allergenProfile, setAllergenProfile] = useState<UserAllergenProfile>({
    selectedAllergens: [],
    updatedAt: "",
  });
  const [halalPreferences, setHalalPreferences] = useState<HalalPreferences>(
    DEFAULT_HALAL_PREFERENCES,
  );
  const [retainScannedImages, setRetainScannedImagesState] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate persisted preferences after mount to keep SSR deterministic.
  useEffect(() => {
    const stored = loadLocalPreferences();
    const retain = loadRetainScannedImages();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional client hydration from localStorage
    setAllergenProfile(stored.allergenProfile);
    setHalalPreferences(stored.halalPreferences);
    setRetainScannedImagesState(retain);
    setIsHydrated(true);
  }, []);

  const toggleAllergen = useCallback((allergenId: AllergenId) => {
    setAllergenProfile((prev) => {
      const nextList = prev.selectedAllergens.includes(allergenId)
        ? prev.selectedAllergens.filter((id) => id !== allergenId)
        : [...prev.selectedAllergens, allergenId];
      const saved = saveSelectedAllergens(nextList);
      return saved.allergenProfile;
    });
  }, []);

  const clearAllergens = useCallback(() => {
    const saved = saveSelectedAllergens([]);
    setAllergenProfile(saved.allergenProfile);
  }, []);

  const updateHalalPreference = useCallback(
    <K extends keyof HalalPreferences>(key: K, value: HalalPreferences[K]) => {
      setHalalPreferences((prev) => {
        const next: HalalPreferences = {
          ...prev,
          [key]: value,
        };
        const saved = saveHalalPreferences(next);
        return saved.halalPreferences;
      });
    },
    [],
  );

  const setRetainScannedImages = useCallback((value: boolean) => {
    saveRetainScannedImages(value);
    setRetainScannedImagesState(value);
  }, []);

  const resetAllPreferences = useCallback(() => {
    const cleared = clearAllLocalData();
    setAllergenProfile(cleared.allergenProfile);
    setHalalPreferences(cleared.halalPreferences);
    setRetainScannedImagesState(false);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      allergenProfile,
      selectedAllergens: allergenProfile.selectedAllergens,
      halalPreferences,
      retainScannedImages,
      isHydrated,
      toggleAllergen,
      clearAllergens,
      updateHalalPreference,
      setRetainScannedImages,
      resetAllPreferences,
    }),
    [
      allergenProfile,
      halalPreferences,
      retainScannedImages,
      isHydrated,
      toggleAllergen,
      clearAllergens,
      updateHalalPreference,
      setRetainScannedImages,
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
