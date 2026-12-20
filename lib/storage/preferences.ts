import { z } from "zod";
import {
  ALLERGEN_IDS,
  DEFAULT_HALAL_PREFERENCES,
  type AllergenId,
  type HalalPreferences,
  type LocalPreferencesState,
} from "@/types";

export const STORAGE_KEY = "allergenscan.preferences.v1" as const;
export const IMAGE_RETENTION_KEY = "allergenscan.retain_images.v1" as const;

const allergenIdSchema = z.enum(ALLERGEN_IDS);

const halalPreferencesSchema = z.object({
  enabled: z.boolean(),
  requireRecognisedCertification: z.boolean(),
  acceptHalalMeatConfirmation: z.boolean(),
  acceptHalalIngredientsWithoutCertification: z.boolean(),
  preferFullyHalalRestaurants: z.boolean(),
  excludePorkOrPorkDerived: z.boolean(),
  excludeAlcoholOrAlcoholContaining: z.boolean(),
  flagGelatin: z.boolean(),
  flagAnimalDerivedFatsAndIngredients: z.boolean(),
  updatedAt: z.string(),
});

const localPreferencesSchema = z.object({
  version: z.literal(1),
  allergenProfile: z.object({
    selectedAllergens: z.array(allergenIdSchema),
    updatedAt: z.string(),
  }),
  halalPreferences: halalPreferencesSchema,
  /** Per Google Maps Platform ToS, only place_id strings may be persisted long-term. */
  savedPlaceIds: z.array(z.string().min(1).max(256)).max(100),
});

export function createDefaultPreferencesState(): LocalPreferencesState {
  return {
    version: 1,
    allergenProfile: {
      selectedAllergens: [],
      updatedAt: "",
    },
    halalPreferences: { ...DEFAULT_HALAL_PREFERENCES },
    savedPlaceIds: [],
  };
}

function getSafeStorage(storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">): Pick<Storage, "getItem" | "setItem" | "removeItem"> | null {
  if (storage) {
    return storage;
  }
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadLocalPreferences(
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): LocalPreferencesState {
  const store = getSafeStorage(storage);
  if (!store) {
    return createDefaultPreferencesState();
  }
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultPreferencesState();
    }
    const parsedJson: unknown = JSON.parse(raw);
    const validated = localPreferencesSchema.safeParse(parsedJson);
    if (!validated.success) {
      return createDefaultPreferencesState();
    }
    // Deduplicate allergen IDs & place IDs defensively
    const uniqueAllergens = Array.from(
      new Set(validated.data.allergenProfile.selectedAllergens),
    );
    const uniquePlaceIds = Array.from(new Set(validated.data.savedPlaceIds));
    return {
      version: 1,
      allergenProfile: {
        selectedAllergens: uniqueAllergens,
        updatedAt: validated.data.allergenProfile.updatedAt,
      },
      halalPreferences: validated.data.halalPreferences,
      savedPlaceIds: uniquePlaceIds,
    };
  } catch {
    return createDefaultPreferencesState();
  }
}

export function saveLocalPreferences(
  state: LocalPreferencesState,
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): boolean {
  const store = getSafeStorage(storage);
  if (!store) {
    return false;
  }
  const validated = localPreferencesSchema.safeParse(state);
  if (!validated.success) {
    return false;
  }
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(validated.data));
    return true;
  } catch {
    return false;
  }
}

export function saveSelectedAllergens(
  selectedAllergens: readonly AllergenId[],
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): LocalPreferencesState {
  const current = loadLocalPreferences(storage);
  const next: LocalPreferencesState = {
    ...current,
    allergenProfile: {
      selectedAllergens: Array.from(new Set(selectedAllergens)),
      updatedAt: new Date().toISOString(),
    },
  };
  saveLocalPreferences(next, storage);
  return next;
}

export function saveHalalPreferences(
  halalPreferences: HalalPreferences,
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): LocalPreferencesState {
  const current = loadLocalPreferences(storage);
  const next: LocalPreferencesState = {
    ...current,
    halalPreferences: {
      ...halalPreferences,
      updatedAt: new Date().toISOString(),
    },
  };
  saveLocalPreferences(next, storage);
  return next;
}

export function loadRetainScannedImages(
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): boolean {
  const store = getSafeStorage(storage);
  if (!store) {
    return false;
  }
  try {
    return store.getItem(IMAGE_RETENTION_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveRetainScannedImages(
  retain: boolean,
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): void {
  const store = getSafeStorage(storage);
  if (!store) {
    return;
  }
  try {
    store.setItem(IMAGE_RETENTION_KEY, retain ? "true" : "false");
  } catch {
    // Ignore quota or privacy-mode storage errors cleanly
  }
}

export function clearAllLocalData(
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): LocalPreferencesState {
  const store = getSafeStorage(storage);
  if (store) {
    try {
      store.removeItem(STORAGE_KEY);
      store.removeItem(IMAGE_RETENTION_KEY);
    } catch {
      // Ignore storage access errors cleanly
    }
  }
  return createDefaultPreferencesState();
}
