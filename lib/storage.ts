/**
 * lib/storage.ts
 * Utilities for saving and loading favorite recipes using Capacitor Preferences.
 * Gracefully handles SSR.
 */

import { Preferences } from '@capacitor/preferences';
import type { Recipe } from "./types";

const FAVORITES_KEY = "ulamify_favorites";

/**
 * Returns an array of favorited recipe IDs asynchronously.
 */
export async function getFavoriteIds(): Promise<string[]> {
  if (typeof window === "undefined") return [];
  try {
    const { value } = await Preferences.get({ key: FAVORITES_KEY });
    return value ? (JSON.parse(value) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * Returns true if the given recipe ID is in favorites.
 */
export async function isFavorite(id: string): Promise<boolean> {
  const ids = await getFavoriteIds();
  return ids.includes(id);
}

/**
 * Toggles a recipe ID in favorites. Returns the new state (true = added).
 */
export async function toggleFavorite(id: string): Promise<boolean> {
  const ids = await getFavoriteIds();
  const idx = ids.indexOf(id);
  
  if (idx === -1) {
    ids.push(id);
    await Preferences.set({ key: FAVORITES_KEY, value: JSON.stringify(ids) });
    return true;
  } else {
    ids.splice(idx, 1);
    await Preferences.set({ key: FAVORITES_KEY, value: JSON.stringify(ids) });
    return false;
  }
}

/**
 * Returns an array of full recipe objects filtered to only those in favorites.
 */
export async function getFavoriteRecipes(allRecipes: Recipe[]): Promise<Recipe[]> {
  const ids = await getFavoriteIds();
  return allRecipes.filter((r) => ids.includes(r.id));
}
