import type { Metadata } from "next";
import { getAllRecipes } from "@/lib/recipes";
import { FavoritesClient } from "@/components/FavoritesClient";
import type { Recipe } from "@/lib/types";

export const metadata: Metadata = {
  title: "My Favorites — Ulamify",
  description: "Your saved Filipino recipes.",
};

export default function FavoritesPage() {
  // Pass all recipes to the client so it can filter by localStorage favorite IDs
  const allRecipes = getAllRecipes() as Recipe[];
  return <FavoritesClient allRecipes={allRecipes} />;
}
