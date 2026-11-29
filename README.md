# Ulamify — AI-Powered Filipino Recipe Discovery

Ulamify helps you decide what to cook next by matching the ingredients already in your kitchen against a curated dataset of **1,885+ authentic Filipino recipes**, with daily suggestions, instant local search, offline favorites, and cross-platform Android support.

## Features

- **Daily Ulam Suggestion:** Deterministically rotates every day in Philippine Standard Time (`Asia/Manila`).
- **AI Pantry Matcher (`/api/suggest`):** Scores candidate recipes by ingredient overlap, minifies prompt payloads, and streams personalized suggestions with missing-ingredient notes via **Google Gemini**.
- **Browse & Search:** Fast client-side filtering across 1,885+ Filipino dishes with `?q=` query URL support.
- **Persistent Favorites & Theme:** Saved locally using `@capacitor/preferences` (and `localStorage` fallback) with smooth light/dark theme switching.
- **Programmatic SEO & GEO:** Static recipe pages (`/recipe/[slug]`) with Schema.org `Recipe` JSON-LD structured data, dynamic `sitemap.xml`, and `robots.txt`.
- **Cross-Platform Android:** Packaged for Android via **Capacitor 8**.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** CSS Modules, CSS Custom Properties (`oklch` color tokens), `next/font/google` (`Playfair Display` + `Plus Jakarta Sans`)
- **AI:** `@google/generative-ai` (`gemini-3.5-flash-lite`) with JSONL streaming and IP time-window rate limiting
- **Mobile:** `@capacitor/core`, `@capacitor/android`, `@capacitor/preferences`
- **Dataset:** [`joackimagno/FILIPINO_RECIPES_2K`](https://huggingface.co/datasets/joackimagno/FILIPINO_RECIPES_2K) (1,885 recipes stored in `public/recipes.json`)
