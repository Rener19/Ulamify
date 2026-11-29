"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import styles from "./IngredientInput.module.css";

interface IngredientInputProps {
  onSearch: (ingredients: string[]) => void;
  loading?: boolean;
}

const MAX_INGREDIENTS = 10;

const SUGGESTIONS = [
  "pork",
  "chicken",
  "beef",
  "tilapia",
  "bangus",
  "shrimp",
  "garlic",
  "onion",
  "tomato",
  "ginger",
  "soy sauce",
  "vinegar",
  "coconut milk",
  "fish sauce",
  "potatoes",
  "eggplant",
  "kangkong",
  "sitaw",
  "kalabasa",
  "pork belly",
  "liempo",
  "tokwa",
];

export function IngredientInput({
  onSearch,
  loading = false,
}: IngredientInputProps) {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const stored = sessionStorage.getItem("ulamify_ai_ingredients");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setIngredients(parsed.slice(0, MAX_INGREDIENTS));
          }
        }
      } catch (e) {
        console.error("Failed to restore ingredients", e);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function updateIngredients(newIngredients: string[]) {
    const capped = newIngredients.slice(0, MAX_INGREDIENTS);
    setIngredients(capped);
    try {
      sessionStorage.setItem("ulamify_ai_ingredients", JSON.stringify(capped));
    } catch {
      // Ignore storage errors
    }
  }

  const atLimit = ingredients.length >= MAX_INGREDIENTS;

  const filteredSuggestions =
    inputValue.length >= 1
      ? SUGGESTIONS.filter(
          (s) =>
            s.toLowerCase().includes(inputValue.toLowerCase()) &&
            !ingredients.includes(s)
        ).slice(0, 6)
      : SUGGESTIONS.filter((s) => !ingredients.includes(s)).slice(0, 8);

  function addIngredient(val: string) {
    if (atLimit) return;
    const trimmed = val.trim().toLowerCase();
    if (!trimmed || ingredients.includes(trimmed)) {
      setInputValue("");
      setShowSuggestions(false);
      return;
    }
    updateIngredients([...ingredients, trimmed]);
    setInputValue("");
    setShowSuggestions(false);
    inputRef.current?.focus();
  }

  function removeIngredient(ing: string) {
    updateIngredients(ingredients.filter((i) => i !== ing));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!showSuggestions) setShowSuggestions(true);
      setActiveIndex((prev) =>
        prev < filteredSuggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if ((e.key === "Enter" || e.key === ",") && inputValue.trim()) {
      e.preventDefault();
      if (
        activeIndex >= 0 &&
        activeIndex < filteredSuggestions.length &&
        showSuggestions
      ) {
        addIngredient(filteredSuggestions[activeIndex]);
      } else {
        addIngredient(inputValue);
      }
    } else if (e.key === "Backspace" && !inputValue && ingredients.length > 0) {
      updateIngredients(ingredients.slice(0, -1));
    }
  }

  function handleSubmit() {
    const trimmed = inputValue.trim().toLowerCase();
    let list = ingredients;
    if (trimmed) {
      list = Array.from(new Set([...ingredients, trimmed])).slice(
        0,
        MAX_INGREDIENTS
      );
      updateIngredients(list);
      setInputValue("");
      setShowSuggestions(false);
    }
    if (list.length > 0) {
      onSearch(list);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.inputArea}>
        {/* Chip tags */}
        {ingredients.map((ing) => (
          <span key={ing} className={styles.chip}>
            {ing}
            <button
              type="button"
              className={styles.chipRemove}
              onClick={() => removeIngredient(ing)}
              aria-label={`Remove ${ing}`}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </span>
        ))}

        <label htmlFor="ingredient-input" className="visually-hidden">
          Add ingredients to search
        </label>

        <div className={styles.inputWrapper}>
          <input
            ref={inputRef}
            id="ingredient-input"
            type="text"
            role="combobox"
            aria-expanded={showSuggestions && filteredSuggestions.length > 0 && !atLimit}
            aria-haspopup="listbox"
            aria-controls="ingredient-suggestions"
            aria-autocomplete="list"
            aria-activedescendant={
              activeIndex >= 0 ? `suggestion-${activeIndex}` : undefined
            }
            className={styles.input}
            placeholder={
              atLimit
                ? "Max 10 ingredients reached"
                : ingredients.length === 0
                  ? "Type ingredients, e.g. pork, garlic…"
                  : "Add more…"
            }
            value={inputValue}
            disabled={atLimit}
            onChange={(e) => {
              setInputValue(e.target.value);
              setShowSuggestions(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
          />
        </div>

        {/* Suggestions dropdown */}
        {showSuggestions && !atLimit && filteredSuggestions.length > 0 && (
          <ul
            id="ingredient-suggestions"
            className={styles.suggestions}
            role="listbox"
            aria-label="Ingredient suggestions"
          >
            {filteredSuggestions.map((s, i) => (
              <li
                key={s}
                id={`suggestion-${i}`}
                role="option"
                aria-selected={activeIndex === i}
                className={`${styles.suggestion} ${
                  activeIndex === i ? styles.suggestionActive : ""
                }`}
                onMouseDown={() => addIngredient(s)}
                onMouseEnter={() => setActiveIndex(i)}
              >
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Quick add popular chips */}
      {ingredients.length === 0 && !inputValue && (
        <div className={styles.quickAdd}>
          <span className={styles.quickAddLabel}>Popular:</span>
          {["pork", "chicken", "garlic", "coconut milk", "soy sauce"].map(
            (s) => (
              <button
                key={s}
                type="button"
                className={styles.quickChip}
                disabled={atLimit}
                onClick={() => addIngredient(s)}
              >
                {s}
              </button>
            )
          )}
        </div>
      )}

      {/* Action bar */}
      <div className={styles.actions}>
        {atLimit && (
          <span className={styles.quickAddLabel} role="status">
            Max 10 ingredients
          </span>
        )}
        {ingredients.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => updateIngredients([])}
          >
            Clear all
          </button>
        )}
        <button
          id="find-recipes-btn"
          type="button"
          className={`btn btn-primary ${styles.searchBtn}`}
          onClick={handleSubmit}
          disabled={loading || (ingredients.length === 0 && !inputValue.trim())}
        >
          {loading ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              Finding recipes…
            </>
          ) : (
            <>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              Find Recipes
            </>
          )}
        </button>
      </div>
    </div>
  );
}
