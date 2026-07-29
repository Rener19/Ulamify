/**
 * Shared TypeScript types for Ulamify.
 * Consumed by both .ts/.tsx files (via import) and .js files (via JSDoc).
 */

export interface Recipe {
  id: string;
  name: string;
  prepTime: string | null;
  cookTime: string | null;
  totalTime: string | null;
  servings: number | null;
  ingredients: string[];
  instructions: string[];
  ingredientNames: string[];
}

export interface AiRecipe extends Recipe {
  aiReason?: string;
  missingIngredients?: string[];
}

export interface AiSuggestion {
  name: string;
  reason: string;
  missingIngredients: string[];
}
