/**
 * lib/storage.ts
 * Utilities for saving and loading favorite recipes from localStorage.
 * Gracefully handles SSR (no localStorage on the server).
 */

import type { Recipe } from "./types";

const FAVORITES_KEY = "ulamify_favorites";

/**
 * Returns an array of favorited recipe IDs.
 */
export function getFavoriteIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * Returns true if the given recipe ID is in favorites.
 */
export function isFavorite(id: string): boolean {
  return getFavoriteIds().includes(id);
}

/**
 * Toggles a recipe ID in favorites. Returns the new state (true = added).
 */
export function toggleFavorite(id: string): boolean {
  const ids = getFavoriteIds();
  const idx = ids.indexOf(id);
  if (idx === -1) {
    ids.push(id);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
    return true;
  } else {
    ids.splice(idx, 1);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
    return false;
  }
}

/**
 * Returns an array of full recipe objects filtered to only those in favorites.
 */
export function getFavoriteRecipes(allRecipes: Recipe[]): Recipe[] {
  const ids = getFavoriteIds();
  return allRecipes.filter((r) => ids.includes(r.id));
}
