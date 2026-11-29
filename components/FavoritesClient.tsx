"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getFavoriteIds } from "@/lib/storage";
import { RecipeCard } from "@/components/RecipeCard";
import { RecipeDrawer } from "@/components/RecipeDrawer";
import styles from "./FavoritesClient.module.css";
import type { Recipe } from "@/lib/types";

export function FavoritesClient() {
  const [favorites, setFavorites] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadFavorites() {
      try {
        const ids = await getFavoriteIds();
        if (cancelled) return;
        if (ids.length === 0) {
          setFavorites([]);
          setLoaded(true);
          return;
        }

        const res = await fetch("/recipes.json");
        const allRecipes = (await res.json()) as Recipe[];
        if (cancelled) return;

        const idSet = new Set(ids);
        setFavorites(allRecipes.filter((r) => idSet.has(r.id)));
      } catch (err) {
        console.error("Failed to load favorite recipes", err);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    loadFavorites();

    return () => {
      cancelled = true;
    };
  }, []);

  function handleFavoriteChange(id: string, isFav: boolean) {
    if (!isFav) {
      setFavorites((prev) => prev.filter((r) => r.id !== id));
    }
  }

  if (!loaded) return null;

  return (
    <>
      <div className={styles.page}>
        <div className={`container ${styles.inner}`}>
          <header className={styles.header}>
            <h1 className={styles.title}>Your Favorites</h1>
            <p className={styles.subtitle}>
              {favorites.length > 0
                ? `${favorites.length} saved ${
                    favorites.length === 1 ? "recipe" : "recipes"
                  }`
                : "Recipes you heart will appear here."}
            </p>
          </header>

          {favorites.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">
                🍳
              </span>
              <h2 className={styles.emptyTitle}>Wala pang paborito</h2>
              <p className={styles.emptyDesc}>
                Browse the recipes on the home page and tap the ♡ to save your
                favorites here.
              </p>
              <Link href="/" className="btn btn-primary">
                Browse Recipes
              </Link>
            </div>
          ) : (
            <div className={styles.grid}>
              {favorites.map((recipe, i) => (
                <div
                  key={recipe.id}
                  className={styles.gridItem}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <RecipeCard
                    recipe={recipe}
                    onSelect={setSelectedRecipe}
                    onFavoriteChange={handleFavoriteChange}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <RecipeDrawer
        recipe={selectedRecipe}
        onClose={() => setSelectedRecipe(null)}
      />
    </>
  );
}
