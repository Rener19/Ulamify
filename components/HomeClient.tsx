"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { RecipeCard } from "@/components/RecipeCard";
import { IngredientInput } from "@/components/IngredientInput";
import { RecipeDrawer } from "@/components/RecipeDrawer";
import styles from "./HomeClient.module.css";
import type { Recipe, AiRecipe } from "@/lib/types";
import { seededShuffle } from "@/lib/utils";

interface HomeClientProps {
  dailyRecipe: Recipe;
  initialRecipes: Recipe[];
}

export function HomeClient({ dailyRecipe, initialRecipes }: HomeClientProps) {
  const [aiResults, setAiResults] = useState<AiRecipe[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | AiRecipe | null>(
    null
  );

  // Browse section state
  const [allRecipes, setAllRecipes] = useState<Recipe[] | null>(null);
  const [actualDailyRecipe, setActualDailyRecipe] = useState<Recipe>(dailyRecipe);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [seed, setSeed] = useState(0);
  const browseRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Restore AI results and URL ?q= query asynchronously to avoid sync setState in effect
    Promise.resolve().then(() => {
      if (cancelled) return;
      const qParam = new URLSearchParams(window.location.search).get("q");
      if (qParam) {
        setSearchQuery(qParam);
      }

      try {
        const stored = sessionStorage.getItem("ulamify_ai_results");
        if (stored) {
          setAiResults(JSON.parse(stored));
        }
      } catch (err) {
        console.error("Failed to restore AI results", err);
      }
    });

    // Fetch all recipes for fast client-side searching
    fetch("/recipes.json")
      .then((r) => r.json())
      .then((data: Recipe[]) => {
        if (cancelled) return;

        // Dynamically calculate the real daily recipe on the client.
        // This prevents the Android app from being permanently stuck on the build-date's recipe.
        const phtDateStr = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Manila",
          year: "numeric",
          month: "numeric",
          day: "numeric",
        }).format(new Date());

        const [month, day, year] = phtDateStr.split("/").map(Number);
        const dateInt = year * 10000 + month * 100 + day;
        const dayIndex = dateInt % data.length;

        setSeed(dateInt);
        setAllRecipes(data);
        setActualDailyRecipe(data[dayIndex]);
      })
      .catch(console.error);

    return () => {
      cancelled = true;
      abortControllerRef.current?.abort();
    };
  }, []);

  // Save AI results to sessionStorage whenever they change
  useEffect(() => {
    if (aiResults !== null) {
      try {
        sessionStorage.setItem("ulamify_ai_results", JSON.stringify(aiResults));
      } catch {
        // Ignore quota errors
      }
    }
  }, [aiResults]);

  const filteredRecipes = useMemo(() => {
    if (!allRecipes) return initialRecipes;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return allRecipes.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.ingredientNames.some((i) => i.toLowerCase().includes(q))
      );
    }

    const featured = initialRecipes.filter(
      (r) => r.id !== actualDailyRecipe.id
    );
    const featuredIds = new Set(featured.map((r) => r.id));
    const remaining = allRecipes.filter(
      (r) => r.id !== actualDailyRecipe.id && !featuredIds.has(r.id)
    );
    return [...featured, ...seededShuffle(remaining, seed)];
  }, [allRecipes, initialRecipes, searchQuery, seed, actualDailyRecipe.id]);

  const browseRecipes = useMemo(() => {
    return filteredRecipes.slice(page * 16, (page + 1) * 16);
  }, [filteredRecipes, page]);

  async function handleSearch(ingredients: string[]) {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setAiLoading(true);
    setAiError(null);
    setAiResults(null);

    try {
      const isCapacitor =
        typeof window !== "undefined" &&
        (window as Window & { Capacitor?: unknown }).Capacitor !== undefined;
      const apiUrl = isCapacitor
        ? "https://ulamify.vercel.app/api/suggest"
        : "/api/suggest";

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong");
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Could not connect to stream");

      const decoder = new TextDecoder();
      let buffer = "";

      // Initialize empty array so the results section appears immediately
      setAiResults([]);
      setTimeout(() => {
        document
          .getElementById("ai-results")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // The server sends full AiRecipe objects formatted as JSONL (one per line)
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        const newResults: AiRecipe[] = [];
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("{")) {
            try {
              const recipe: AiRecipe = JSON.parse(trimmed);
              newResults.push(recipe);
            } catch {
              // Ignore partial/malformed lines
            }
          }
        }

        if (newResults.length > 0) {
          setAiResults((prev) => {
            const existing = prev || [];
            const merged = [...existing];
            for (const r of newResults) {
              if (!merged.some((m) => m.id === r.id)) {
                merged.push(r);
              }
            }
            return merged;
          });
        }
      }

      if (buffer.trim().startsWith("{")) {
        try {
          const recipe: AiRecipe = JSON.parse(buffer.trim());
          setAiResults((prev) => {
            const existing = prev || [];
            if (existing.some((m) => m.id === recipe.id)) return existing;
            return [...existing, recipe];
          });
        } catch {
          // Ignore trailing malformed line
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setAiError((err as Error).message);
    } finally {
      if (abortControllerRef.current === controller) {
        setAiLoading(false);
      }
    }
  }

  function handleClearAiResults() {
    abortControllerRef.current?.abort();
    setAiLoading(false);
    setAiResults(null);
    setAiError(null);
    try {
      sessionStorage.removeItem("ulamify_ai_results");
    } catch {
      // Ignore storage errors
    }
  }

  function scrollToBrowseTop() {
    const y = browseRef.current
      ? browseRef.current.getBoundingClientRect().top + window.scrollY - 80
      : 0;
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  return (
    <>
      {/* Hero section */}
      <section className={styles.hero} aria-labelledby="hero-heading">
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroText}>
            <h1 id="hero-heading" className={styles.heroTitle}>
              Today&apos;s <em>Suggestion</em>
            </h1>
            <p className={styles.heroSubtitle}>
              Everyday Filipino recipe discovery — powered by AI. Tell us
              what&apos;s in your kitchen and we&apos;ll find the perfect ulam.
            </p>
          </div>

          {/* Daily Ulam card */}
          <div
            className={styles.dailyCard}
            onClick={() => setSelectedRecipe(actualDailyRecipe)}
            role="button"
            tabIndex={0}
            aria-label={`View today's ulam: ${actualDailyRecipe.name}`}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedRecipe(actualDailyRecipe);
              }
            }}
          >
            <span className={styles.dailyBadge}>Today&apos;s Suggestion</span>
            <h2 className={styles.dailyTitle}>{actualDailyRecipe.name}</h2>
            <div className={styles.dailyMeta}>
              {actualDailyRecipe.totalTime && (
                <span className={styles.dailyMetaItem}>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  {actualDailyRecipe.totalTime}
                </span>
              )}
              <span className={styles.dailyMetaItem}>
                {actualDailyRecipe.ingredients.length} ingredients
              </span>
            </div>
            <div className={styles.dailyIngredients}>
              {actualDailyRecipe.ingredientNames.slice(0, 4).map((ing) => (
                <span key={ing} className="tag">
                  {ing}
                </span>
              ))}
            </div>
            <span
              className={`btn btn-primary btn-sm ${styles.dailyCta}`}
              aria-hidden="true"
            >
              View Recipe →
            </span>
          </div>
        </div>
      </section>

      {/* AI Ingredient Finder */}
      <section className={styles.aiSection} aria-labelledby="ai-heading">
        <div className="container">
          <div className={styles.aiHeader}>
            <h2 id="ai-heading" className={styles.sectionTitle}>
              What&apos;s in your ref?
            </h2>
            <p className={styles.sectionDesc}>
              List your available ingredients and our AI will suggest the best
              Filipino dishes you can cook right now.
            </p>
          </div>

          <IngredientInput onSearch={handleSearch} loading={aiLoading} />

          {/* AI Results */}
          {(aiResults || aiError) && (
            <div id="ai-results" className={styles.aiResults}>
              {aiError && (
                <div className={styles.errorBox} role="alert">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  {aiError}
                </div>
              )}

              {aiResults && (
                <>
                  <div className={styles.aiResultsHeader}>
                    <h3 className={styles.aiResultsTitle}>
                      AI Suggestions
                      <span className={styles.aiResultsBadge}>
                        {aiResults.length} recipes
                      </span>
                    </h3>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={handleClearAiResults}
                    >
                      Clear results
                    </button>
                  </div>
                  <div className={styles.aiGrid}>
                    {aiResults.map((recipe, i) => (
                      <div
                        key={recipe.id}
                        className={styles.aiResultItem}
                        style={{ animationDelay: `${i * 60}ms` }}
                      >
                        <RecipeCard
                          recipe={recipe}
                          variant="default"
                          onSelect={setSelectedRecipe}
                        />
                        {recipe.aiReason && (
                          <p className={styles.aiReason}>
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 15h-2v-2h2zm0-4h-2V7h2z" />
                            </svg>
                            {recipe.aiReason}
                          </p>
                        )}
                        {recipe.missingIngredients &&
                          recipe.missingIngredients.length > 0 && (
                            <p className={styles.aiMissing}>
                              Also need:{" "}
                              {recipe.missingIngredients.slice(0, 3).join(", ")}
                            </p>
                          )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Browse section */}
      <section
        className={`${styles.browseSection} section`}
        aria-labelledby="browse-heading"
      >
        <div className="container">
          <div className={styles.browseHeader}>
            <div className={styles.browseTitleArea}>
              <h2 id="browse-heading" className={styles.sectionTitle}>
                Browse Recipes
              </h2>
              <p className={styles.sectionDesc}>
                Explore {allRecipes ? allRecipes.length : 1885}+ authentic
                Filipino dishes from our collection.
              </p>
            </div>

            {/* Search Bar */}
            <div className={styles.browseSearch}>
              <div className={styles.searchInputWrapper}>
                <svg
                  className={styles.searchIcon}
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  placeholder="Search recipes..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(0);
                  }}
                  className={styles.searchInput}
                  aria-label="Search recipes"
                />
              </div>
            </div>
          </div>

          {browseRecipes.length === 0 && searchQuery.trim() && (
            <div className={styles.noResults}>
              <p>
                No recipes found matching &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
          )}

          <div ref={browseRef} className={styles.grid}>
            {browseRecipes.map((recipe, i) => (
              <div
                key={recipe.id}
                className={styles.gridItem}
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <RecipeCard
                  recipe={recipe}
                  variant="default"
                  onSelect={setSelectedRecipe}
                />
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {allRecipes && filteredRecipes.length > 16 && (
            <div className={styles.pagination}>
              <button
                type="button"
                className={`btn btn-secondary ${styles.pageBtn}`}
                disabled={page === 0}
                onClick={() => {
                  setPage((p) => Math.max(0, p - 1));
                  scrollToBrowseTop();
                }}
              >
                ← Previous
              </button>
              <span className={styles.pageInfo}>
                Page {page + 1} of {Math.ceil(filteredRecipes.length / 16)}
              </span>
              <button
                type="button"
                className={`btn btn-primary ${styles.pageBtn}`}
                disabled={page >= Math.floor((filteredRecipes.length - 1) / 16)}
                onClick={() => {
                  setPage((p) => p + 1);
                  scrollToBrowseTop();
                }}
              >
                Next Page →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* How Ulamify Works & FAQ */}
      <section
        className={styles.editorialSection}
        aria-labelledby="how-it-works-heading"
      >
        <div className="container">
          <h2 id="how-it-works-heading" className={styles.sectionTitle}>
            How Ulamify Works
          </h2>
          <p className={styles.sectionDesc}>
            Skip the daily &ldquo;Anong ulam?&rdquo; dilemma. Ulamify pairs
            pantry matching with AI recommendations tailored to Filipino home
            cooking.
          </p>

          <ol className={styles.stepsGrid}>
            <li className={styles.stepCard}>
              <span className={styles.stepBadge} aria-hidden="true">
                1
              </span>
              <h3 className={styles.stepTitle}>Add Pantry Ingredients</h3>
              <p className={styles.stepBody}>
                Type up to 10 items already in your ref or kusina—like pork,
                chicken, garlic, soy sauce, vinegar, or coconut milk.
              </p>
            </li>
            <li className={styles.stepCard}>
              <span className={styles.stepBadge} aria-hidden="true">
                2
              </span>
              <h3 className={styles.stepTitle}>Get AI Ulam Picks</h3>
              <p className={styles.stepBody}>
                Our AI ranks the closest dishes from 1,885+ Filipino recipes and
                streams why each dish fits plus any missing ingredients.
              </p>
            </li>
            <li className={styles.stepCard}>
              <span className={styles.stepBadge} aria-hidden="true">
                3
              </span>
              <h3 className={styles.stepTitle}>Cook &amp; Save Favorites</h3>
              <p className={styles.stepBody}>
                Follow step-by-step measurements and cooking times, and heart
                your go-to dishes for offline access anytime.
              </p>
            </li>
          </ol>

          <div className={styles.faqBlock} aria-labelledby="faq-heading">
            <h2 id="faq-heading" className={styles.sectionTitle}>
              Frequently Asked Questions
            </h2>
            <div className={styles.faqList}>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>
                  What is Ulamify?
                </summary>
                <p className={styles.faqAnswer}>
                  Ulamify is a free AI-powered Filipino recipe discovery app
                  that helps you decide what ulam to cook based on the
                  ingredients already in your kitchen, featuring over 1,885
                  authentic Filipino dishes.
                </p>
              </details>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>
                  How does the AI ingredient matcher work?
                </summary>
                <p className={styles.faqAnswer}>
                  Enter up to 10 ingredients from your fridge or pantry—such as
                  chicken, pork, garlic, soy sauce, or coconut milk—and Ulamify
                  ranks matching Filipino recipes and streams personalized
                  recommendations with missing-ingredient notes.
                </p>
              </details>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>
                  Is Ulamify free and does it require an account?
                </summary>
                <p className={styles.faqAnswer}>
                  Yes, Ulamify is completely free to use with no sign-up or
                  account required. Your saved favorite recipes and theme
                  preferences are stored locally on your device.
                </p>
              </details>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>
                  Can I use Ulamify on Android?
                </summary>
                <p className={styles.faqAnswer}>
                  Yes. Ulamify works on both desktop and mobile web browsers and
                  is also packaged as an Android app with offline browsing and
                  saved favorites.
                </p>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* Recipe Drawer / Detail overlay */}
      <RecipeDrawer
        recipe={selectedRecipe}
        onClose={() => setSelectedRecipe(null)}
      />
    </>
  );
}
