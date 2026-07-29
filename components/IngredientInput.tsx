"use client";

import { useState, useRef, KeyboardEvent } from "react";
import styles from "./IngredientInput.module.css";

interface IngredientInputProps {
  onSearch: (ingredients: string[]) => void;
  loading?: boolean;
}

const SUGGESTIONS = [
  "pork", "chicken", "beef", "tilapia", "bangus", "shrimp",
  "garlic", "onion", "tomato", "ginger",
  "soy sauce", "vinegar", "coconut milk", "fish sauce",
  "potatoes", "eggplant", "kangkong", "sitaw", "kalabasa",
  "pork belly", "liempo", "tokwa",
];

export function IngredientInput({ onSearch, loading = false }: IngredientInputProps) {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredSuggestions = inputValue.length >= 1
    ? SUGGESTIONS.filter(
        (s) =>
          s.toLowerCase().includes(inputValue.toLowerCase()) &&
          !ingredients.includes(s)
      ).slice(0, 6)
    : SUGGESTIONS.filter((s) => !ingredients.includes(s)).slice(0, 8);

  function addIngredient(val: string) {
    const trimmed = val.trim().toLowerCase();
    if (!trimmed || ingredients.includes(trimmed)) return;
    setIngredients((prev) => [...prev, trimmed]);
    setInputValue("");
    setShowSuggestions(false);
    inputRef.current?.focus();
  }

  function removeIngredient(ing: string) {
    setIngredients((prev) => prev.filter((i) => i !== ing));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === ",") && inputValue.trim()) {
      e.preventDefault();
      addIngredient(inputValue);
    } else if (e.key === "Backspace" && !inputValue && ingredients.length > 0) {
      setIngredients((prev) => prev.slice(0, -1));
    }
  }

  function handleSubmit() {
    if (inputValue.trim()) addIngredient(inputValue);
    if (ingredients.length > 0 || inputValue.trim()) {
      const list = inputValue.trim()
        ? [...ingredients, inputValue.trim().toLowerCase()]
        : ingredients;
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
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </span>
        ))}

        <input
          ref={inputRef}
          id="ingredient-input"
          type="text"
          className={styles.input}
          placeholder={ingredients.length === 0 ? "Type ingredients, e.g. pork, garlic…" : "Add more…"}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          aria-label="Add ingredient"
          aria-expanded={showSuggestions}
          aria-autocomplete="list"
        />
      </div>

      {/* Suggestions dropdown */}
      {showSuggestions && filteredSuggestions.length > 0 && (
        <ul className={styles.suggestions} role="listbox" aria-label="Ingredient suggestions">
          {filteredSuggestions.map((s) => (
            <li
              key={s}
              role="option"
              aria-selected={false}
              className={styles.suggestion}
              onMouseDown={() => addIngredient(s)}
            >
              {s}
            </li>
          ))}
        </ul>
      )}

      {/* Quick add popular chips */}
      {ingredients.length === 0 && !inputValue && (
        <div className={styles.quickAdd}>
          <span className={styles.quickAddLabel}>Popular:</span>
          {["pork", "chicken", "garlic", "coconut milk", "soy sauce"].map((s) => (
            <button
              key={s}
              type="button"
              className={styles.quickChip}
              onClick={() => addIngredient(s)}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Action bar */}
      <div className={styles.actions}>
        {ingredients.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setIngredients([])}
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
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
