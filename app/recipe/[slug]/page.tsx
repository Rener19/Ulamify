import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getRecipeById,
  getFeaturedRecipes,
  FEATURED_RECIPE_ID_SET,
} from "@/lib/recipes";
import { parseDurationToIso8601 } from "@/lib/utils";
import { FavoriteButton } from "@/components/FavoriteButton";
import styles from "@/components/RecipeDrawer.module.css";
import Link from "next/link";

interface RecipePageProps {
  params: Promise<{
    slug: string;
  }>;
}

// Return 404 for non-featured recipe slugs so Google drops old scraped URLs quickly
export const dynamicParams = false;

// Generate static parameters only for the 25 curated flagship recipes
export async function generateStaticParams() {
  return getFeaturedRecipes().map((recipe) => ({
    slug: recipe.id,
  }));
}

// Generate dynamic SEO metadata for each curated recipe
export async function generateMetadata({
  params,
}: RecipePageProps): Promise<Metadata> {
  const { slug } = await params;
  const recipe = FEATURED_RECIPE_ID_SET.has(slug)
    ? getRecipeById(slug)
    : undefined;

  if (!recipe) {
    return {
      title: "Recipe Not Found - Ulamify",
    };
  }

  const metaParts = [
    recipe.totalTime ? `Takes ${recipe.totalTime}` : null,
    recipe.servings ? `serves ${recipe.servings}` : null,
  ].filter(Boolean);
  const details = metaParts.length > 0 ? ` ${metaParts.join(" and ")}.` : "";
  const description = `Learn how to cook ${recipe.name}.${details} Authentic Filipino cuisine on Ulamify.`;

  return {
    title: `${recipe.name} Recipe - Ulamify`,
    description,
    alternates: {
      canonical: `/recipe/${recipe.id}`,
    },
    openGraph: {
      title: `${recipe.name} - Ulamify`,
      description,
      type: "article",
      images: [
        {
          url: "/feature-graphic-1024.png",
          width: 1024,
          height: 500,
          alt: `${recipe.name} — Ulamify`,
        },
      ],
    },
  };
}

export default async function RecipePage({ params }: RecipePageProps) {
  const { slug } = await params;
  const recipe = FEATURED_RECIPE_ID_SET.has(slug)
    ? getRecipeById(slug)
    : undefined;

  if (!recipe) {
    notFound();
  }

  // Construct JSON-LD Structured Data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.name,
    description: `Authentic Filipino recipe for ${recipe.name}`,
    image: "https://ulamify.vercel.app/feature-graphic-1024.png",
    author: {
      "@type": "Organization",
      name: "Ulamify",
    },
    recipeCuisine: "Filipino",
    keywords: recipe.ingredientNames.join(", "),
    recipeIngredient: recipe.ingredients,
    recipeInstructions: recipe.instructions.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      text: step,
    })),
    prepTime: parseDurationToIso8601(recipe.prepTime),
    cookTime: parseDurationToIso8601(recipe.cookTime),
    totalTime: parseDurationToIso8601(recipe.totalTime),
    recipeYield: recipe.servings ? `${recipe.servings} servings` : undefined,
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        backgroundColor: "var(--bg-base)",
        minHeight: "100vh",
        padding: "20px 12px",
      }}
    >
      {/* Inject JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Main Recipe Card (reusing drawer styles) */}
      <article
        className={styles.drawer}
        style={{
          height: "auto",
          minHeight: "80vh",
          borderRadius: "16px",
          boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
          animation: "none",
          transform: "none",
          position: "relative",
        }}
      >
        <div className={styles.header}>
          <div className={styles.headerActions}>
            <Link
              href="/"
              className={styles.backBtn}
              aria-label="Back to home"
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
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </Link>

            <FavoriteButton
              recipeId={recipe.id}
              recipeName={recipe.name}
              id={`fav-btn-page-${recipe.id}`}
            />
          </div>

          <div className={styles.headerContent}>
            <h1 className={styles.title}>{recipe.name}</h1>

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

        <div className={styles.body} style={{ overflowY: "visible" }}>
          <section aria-labelledby="ing-heading">
            <h2 id="ing-heading" className={styles.sectionHeading}>
              <span className={styles.sectionIcon} aria-hidden="true">
                🥬
              </span>
              Ingredients
              <span className={styles.countBadge}>{recipe.ingredients.length}</span>
            </h2>
            <ul className={styles.ingredientList}>
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className={styles.ingredientItem}>
                  <span className={styles.ingredientDot} aria-hidden="true" />
                  {ing}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="inst-heading">
            <h2 id="inst-heading" className={styles.sectionHeading}>
              <span className={styles.sectionIcon} aria-hidden="true">
                👨‍🍳
              </span>
              Instructions
            </h2>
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
      </article>
    </div>
  );
}
