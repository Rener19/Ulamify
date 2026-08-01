"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { isFavorite, toggleFavorite } from "@/lib/storage";
import Link from "next/link";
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
  
  // Combine extracted short names with full ingredients to ensure we always have a complete list of tags
  // to fill the card's available space, even if the dataset is missing some short names.
  const fullTagList = useMemo(() => {
    const list = [...(recipe.ingredientNames || [])];
    const total = recipe.ingredients?.length || 0;
    for (let i = list.length; i < total; i++) {
      // Fallback to the raw ingredient string if short name is missing
      if (recipe.ingredients[i]) {
        list.push(recipe.ingredients[i]);
      }
    }
    return list;
  }, [recipe.ingredientNames, recipe.ingredients]);
  
  const measureRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState<number>(3); // Default to 3 for SSR

  useEffect(() => {
    if (!measureRef.current) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const container = entry.target as HTMLElement;
        const children = Array.from(container.children) as HTMLElement[];
        
        // The last child is the +99 tag
        const moreTag = children.pop(); 
        if (!moreTag) continue;
        
        const gap = 8; // var(--space-2) is 8px
        const moreTagWidth = moreTag.offsetWidth;
        
        // Use containerHeight of the parent (.tagsContainer) which is flex: 1 and stretched
        const parent = container.parentElement;
        if (!parent) return;
        
        const containerWidth = parent.clientWidth;
        const containerHeight = parent.clientHeight;
        const lineHeight = children.length > 0 ? children[0].offsetHeight : 28;
        
        // Pass 1: Can we fit ALL tags perfectly?
        let totalWidth = 0;
        for (let i = 0; i < children.length; i++) {
           totalWidth += children[i].offsetWidth + (i > 0 ? gap : 0);
        }
        
        // If they all fit on one line, or if the container is tall enough to fit them all when wrapped naturally.
        // We can just simulate the wrapping for ALL of them and see if it fits.
        let fitsAll = true;
        let simX = 0;
        let simY = 0;
        for (let i = 0; i < children.length; i++) {
          let nextX = simX + (i > 0 ? gap : 0) + children[i].offsetWidth;
          if (nextX > containerWidth && i > 0) {
            nextX = children[i].offsetWidth;
            simY += lineHeight + gap;
          }
          if (simY + lineHeight > containerHeight) {
            fitsAll = false;
            break;
          }
          simX = nextX;
        }

        if (fitsAll) {
           setVisibleCount(children.length);
           continue;
        }
        
        // Pass 2: Calculate how many fit leaving room for the +X tag
        let count = 0;
        let x = 0;
        let y = 0;
        
        for (let i = 0; i < children.length; i++) {
          const w = children[i].offsetWidth;
          
          let testX = x + (count > 0 ? gap : 0) + w;
          let testY = y;
          
          if (testX > containerWidth && count > 0) {
            testX = w;
            testY += lineHeight + gap;
          }
          
          let finalX = testX + gap + moreTagWidth;
          let finalY = testY;
          if (finalX > containerWidth) {
            finalY += lineHeight + gap;
          }
          
          if (finalY + lineHeight > containerHeight) {
            break;
          }
          
          x = testX;
          y = testY;
          count++;
        }
        
        setVisibleCount(Math.max(3, count));
      }
    });
    
    observer.observe(measureRef.current);
    return () => observer.disconnect();
  }, [fullTagList]);

  const previewIngredients = fullTagList.slice(0, visibleCount);
  const remainingCount = recipe.ingredients.length - previewIngredients.length;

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
            <Link
              href={`/recipe/${recipe.id}`}
              className={styles.cardAction}
              onClick={(e) => {
                if (onSelect) {
                  e.preventDefault();
                  onSelect(recipe);
                }
              }}
              aria-expanded={false}
              itemProp="name"
            >
              {recipe.name}
            </Link>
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
        {recipe.ingredientNames.length > 0 && (
          <div className={styles.tagsContainer} aria-label="Key ingredients">
            {/* Visible rendering */}
            <div className={styles.tags}>
              {previewIngredients.map((ing, idx) => (
                <span key={`visible-${ing}-${idx}`} className="tag" itemProp="recipeIngredient">
                  {ing}
                </span>
              ))}
              {remainingCount > 0 && (
                <span className={`tag ${styles.moreTag}`}>
                  +{remainingCount}
                </span>
              )}
            </div>
            
            {/* Hidden Measurement layer */}
            <div ref={measureRef} className={styles.tagsMeasure} aria-hidden="true">
              {fullTagList.map((ing, idx) => (
                <span key={`measure-${ing}-${idx}`} className="tag">
                  {ing}
                </span>
              ))}
              <span className={`tag ${styles.moreTag}`}>
                +{recipe.ingredients.length}
              </span>
            </div>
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
