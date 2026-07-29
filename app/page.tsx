import { getDailyRecipe, getRandomRecipes } from "@/lib/recipes";
import { HomeClient } from "@/components/HomeClient";
import type { Recipe } from "@/lib/types";

export default function HomePage() {
  const dailyRecipe = getDailyRecipe() as Recipe;
  const browseRecipes = getRandomRecipes(12, [dailyRecipe.id]) as Recipe[];

  return (
    <HomeClient
      dailyRecipe={dailyRecipe}
      initialRecipes={browseRecipes}
    />
  );
}
