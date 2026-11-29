"use client";

import { useEffect, useRef, useState } from "react";
import { isFavorite, toggleFavorite } from "@/lib/storage";
import styles from "./RecipeCard.module.css";

interface FavoriteButtonProps {
  recipeId: string;
  recipeName: string;
  onFavoriteChange?: (id: string, isFav: boolean) => void;
  className?: string;
  id?: string;
}

export function FavoriteButton({
  recipeId,
  recipeName,
  onFavoriteChange,
  className = "",
  id,
}: FavoriteButtonProps) {
  const [fav, setFav] = useState(false);
  const [favAnimating, setFavAnimating] = useState(false);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    isFavorite(recipeId).then((result) => {
      if (!cancelled) setFav(result);
    });
    return () => {
      cancelled = true;
      if (animTimerRef.current) {
        clearTimeout(animTimerRef.current);
      }
    };
  }, [recipeId]);

  async function handleFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = await toggleFavorite(recipeId);
    setFav(next);
    setFavAnimating(true);
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    animTimerRef.current = setTimeout(() => setFavAnimating(false), 400);
    onFavoriteChange?.(recipeId, next);
  }

  return (
    <button
      id={id}
      type="button"
      className={`${styles.favBtn} ${fav ? styles.favActive : ""} ${
        favAnimating ? styles.favPop : ""
      } ${className}`.trim()}
      onClick={handleFavorite}
      aria-label={
        fav
          ? `Remove ${recipeName} from favorites`
          : `Add ${recipeName} to favorites`
      }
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
  );
}
