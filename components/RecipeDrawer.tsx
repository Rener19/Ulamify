"use client";

import { useEffect, useRef } from "react";
import { FavoriteButton } from "@/components/FavoriteButton";
import styles from "./RecipeDrawer.module.css";
import type { AiRecipe as Recipe } from "@/lib/types";

interface RecipeDrawerProps {
  recipe: Recipe | null;
  onClose: () => void;
}

export function RecipeDrawer({ recipe, onClose }: RecipeDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!recipe) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        // Find all focusable elements inside the drawer
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );

        if (focusable.length === 0) return;

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (e.shiftKey) {
          // If Shift+Tab and on first element, wrap to last
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          // If Tab and on last element, wrap to first
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    }

    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => drawerRef.current?.focus(), 50);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [recipe, onClose]);

  if (!recipe) return null;

  return (
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={recipe.name}
    >
      <div ref={drawerRef} className={styles.drawer} tabIndex={-1}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerActions}>
            <FavoriteButton
              recipeId={recipe.id}
              recipeName={recipe.name}
              id={`fav-btn-drawer-${recipe.id}`}
            />

            <button
              id="close-recipe-btn"
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close recipe"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className={styles.headerContent}>
            <h2 className={styles.title}>{recipe.name}</h2>

            {/* AI reason badge */}
            {recipe.aiReason && (
              <div className={styles.aiReason}>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 15h-2v-2h2zm0-4h-2V7h2z" />
                </svg>
                {recipe.aiReason}
              </div>
            )}

            {/* Meta row */}
            <div className={styles.meta}>
              {recipe.prepTime && (
                <div className={styles.metaCard}>
                  <span className={styles.metaLabel}>Prep</span>
                  <span className={styles.metaValue}>{recipe.prepTime}</span>
                </div>
              )}
              {recipe.cookTime && (
                <div className={styles.metaCard}>
                  <span className={styles.metaLabel}>Cook</span>
                  <span className={styles.metaValue}>{recipe.cookTime}</span>
                </div>
              )}
              {recipe.totalTime && (
                <div className={styles.metaCard}>
                  <span className={styles.metaLabel}>Total</span>
                  <span className={styles.metaValue}>{recipe.totalTime}</span>
                </div>
              )}
              {recipe.servings && (
                <div className={styles.metaCard}>
                  <span className={styles.metaLabel}>Serves</span>
                  <span className={styles.metaValue}>{recipe.servings}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className={styles.body}>
          {/* Ingredients */}
          <section aria-labelledby="drawer-ing-heading">
            <h3 id="drawer-ing-heading" className={styles.sectionHeading}>
              <span className={styles.sectionIcon} aria-hidden="true">
                🥬
              </span>
              Ingredients
              <span className={styles.countBadge}>{recipe.ingredients.length}</span>
            </h3>
            <ul className={styles.ingredientList}>
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className={styles.ingredientItem}>
                  <span className={styles.ingredientDot} aria-hidden="true" />
                  {ing}
                </li>
              ))}
            </ul>

            {recipe.missingIngredients && recipe.missingIngredients.length > 0 && (
              <div className={styles.missingBox}>
                <p className={styles.missingTitle}>You might still need:</p>
                <div className={styles.missingTags}>
                  {recipe.missingIngredients.map((m) => (
                    <span key={m} className="tag tag-amber">
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Instructions */}
          <section aria-labelledby="drawer-inst-heading">
            <h3 id="drawer-inst-heading" className={styles.sectionHeading}>
              <span className={styles.sectionIcon} aria-hidden="true">
                👨‍🍳
              </span>
              Instructions
            </h3>
            <ol className={styles.instructionList}>
              {recipe.instructions.map((step, i) => (
                <li key={i} className={styles.step}>
                  <span className={styles.stepNumber} aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className={styles.stepText}>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
