"use client";

import { useState, useEffect } from "react";
import { isFavorite, toggleFavorite } from "@/lib/storage";
import styles from "./RecipeCard.module.css";
import type { Recipe } from "@/lib/types";

interface RecipeCardProps {
  recipe: Recipe;
  featured?: boolean;
  variant?: "default" | "hero";
  onFavoriteChange?: (id: string, isFav: boolean) => void;
  onSelect?: (recipe: Recipe) => void;
}

export function RecipeCard({ recipe, featured = false, variant = "default", onFavoriteChange, onSelect }: RecipeCardProps) {
  const [fav, setFav] = useState(false);
  const [favAnimating, setFavAnimating] = useState(false);

  useEffect(() => {
    isFavorite(recipe.id).then(setFav);
  }, [recipe.id]);

  async function handleFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = await toggleFavorite(recipe.id);
    setFav(next);
    setFavAnimating(true);
    setTimeout(() => setFavAnimating(false), 400);
    onFavoriteChange?.(recipe.id, next);
  }

  const displayTime = recipe.totalTime || recipe.cookTime || null;
  const ingredientCount = recipe.ingredients.length;
  // Take the first 3 ingredient names for preview tags
  const previewIngredients = recipe.ingredientNames.slice(0, 3);

  return (
    <article
      className={`${styles.card} ${featured ? styles.featured : ""} ${variant === "hero" ? styles.heroCard : ""}`}
      aria-label={recipe.name}
      itemScope
      itemType="https://schema.org/Recipe"
    >
      {/* Color accent strip derived from recipe id for visual variety */}
      <div className={styles.accentStrip} aria-hidden="true" />

      <div className={styles.body}>
        <header className={styles.header}>
          <h3 className={styles.title}>
            <button
              className={styles.cardAction}
              onClick={() => onSelect?.(recipe)}
              aria-expanded={false}
              itemProp="name"
            >
              {recipe.name}
            </button>
          </h3>
          <button
            id={`fav-btn-${recipe.id}`}
            className={`${styles.favBtn} ${fav ? styles.favActive : ""} ${favAnimating ? styles.favPop : ""}`}
            onClick={handleFavorite}
            aria-label={fav ? `Remove ${recipe.name} from favorites` : `Add ${recipe.name} to favorites`}
            aria-pressed={fav}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill={fav ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </header>

        {/* Ingredient preview tags */}
        {previewIngredients.length > 0 && (
          <div className={styles.tags} aria-label="Key ingredients">
            {previewIngredients.map((ing) => (
              <span key={ing} className="tag" itemProp="recipeIngredient">
                {ing}
              </span>
            ))}
            {recipe.ingredientNames.length > 3 && (
              <span className={`tag ${styles.moreTag}`}>
                +{recipe.ingredientNames.length - 3}
              </span>
            )}
          </div>
        )}

        <footer className={styles.footer}>
          <div className={styles.meta}>
            {displayTime && (
              <span className={styles.metaItem} title="Total cooking time">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                {displayTime}
              </span>
            )}
            {servingsLabel(recipe.servings)}
            <span className={styles.metaItem} title="Number of ingredients">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 2l1.5 1.5M9 2l-1.5 1.5M6 2v3" />
                <path d="M6 5C4.5 5 3 7 3 9c0 1.5.8 3 2 3.8V20a1 1 0 0 0 2 0v-7.2C8.2 12 9 10.5 9 9c0-2-1.5-4-3-4z" />
                <path d="M14 2v6h6V2" />
                <path d="M17 8v12" />
              </svg>
              {ingredientCount} ingredients
            </span>
          </div>
        </footer>
      </div>
    </article>
  );
}

function servingsLabel(servings: number | null) {
  if (!servings) return null;
  return (
    <span className={styles.metaItem} title="Servings">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
      {servings} servings
    </span>
  );
}
