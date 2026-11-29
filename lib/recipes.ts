/**
 * lib/recipes.ts
 * Server-side utility to load and query the local recipes JSON file.
 */

import path from "path";
import fs from "fs";
import type { Recipe } from "./types";
import { fisherYatesShuffle } from "./utils";

let _cachedRecipes: Recipe[] | null = null;

export const FEATURED_RECIPE_IDS = [
  "pork-adobo",
  "chicken-adobo",
  "pork-sinigang-sa-kamias",
  "pork-menudo",
  "kare-kare-tripas",
  "lechon-kawali",
  "pinoy-pork-sisig",
  "bistek-tagalog-recipe",
  "tinolang-manok",
  "bicol-express",
  "beef-caldereta",
  "pork-mechado-recipe",
  "chicken-afritada",
  "dinuguan",
  "pinakbet",
  "laing",
  "ginisang-monggo",
  "pancit-canton-recipe",
  "lumpiang-shanghai",
  "arroz-caldo",
  "bulalo",
  "nilagang-baka",
  "chicken-inasal",
  "homemade-pork-tocino",
  "tortang-talong",
] as const;

export const FEATURED_RECIPE_ID_SET = new Set<string>(FEATURED_RECIPE_IDS);

/**
 * Returns the curated signature Filipino recipes in deterministic order.
 */
export function getFeaturedRecipes(): Recipe[] {
  const byId = new Map(getAllRecipes().map((r) => [r.id, r]));
  return FEATURED_RECIPE_IDS.map((id) => byId.get(id)).filter(
    (r): r is Recipe => Boolean(r)
  );
}

/**
 * Loads the recipes from public/recipes.json (cached after first load).
 * This must only be called server-side (in Server Components or API routes).
 */
export function getAllRecipes(): Recipe[] {
  if (_cachedRecipes) return _cachedRecipes;
  const filePath = path.join(process.cwd(), "public", "recipes.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  _cachedRecipes = JSON.parse(raw) as Recipe[];
  return _cachedRecipes;
}

/**
 * Returns a single recipe by its slug ID.
 */
export function getRecipeById(id: string): Recipe | undefined {
  return getAllRecipes().find((r) => r.id === id);
}

/**
 * Returns a deterministic "recipe of the day" based on the current date in Philippine Time.
 * Rotates daily but is consistent for all users on the same day.
 */
export function getDailyRecipe(): Recipe {
  const recipes = getAllRecipes();
  
  // Get current time in Philippines exactly
  const phtDateStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  }).format(new Date()); // format is "M/D/YYYY"
  
  const [month, day, year] = phtDateStr.split('/').map(Number);
  
  // Create a pseudo-integer from the date to pick a consistent recipe
  const dateInt = year * 10000 + month * 100 + day;
  const dayIndex = dateInt % recipes.length;
  
  return recipes[dayIndex];
}

/**
 * Returns n random recipes, excluding any IDs in the exclude list.
 */
export function getRandomRecipes(n = 8, excludeIds: string[] = []): Recipe[] {
  const recipes = getAllRecipes().filter((r) => !excludeIds.includes(r.id));
  return fisherYatesShuffle(recipes).slice(0, n);
}

/**
 * Searches recipes by name or ingredient names.
 */
export function searchRecipes(query: string, limit = 20): Recipe[] {
  const q = query.toLowerCase();
  return getAllRecipes()
    .filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.ingredientNames.some((i) => i.toLowerCase().includes(q))
    )
    .slice(0, limit);
}
