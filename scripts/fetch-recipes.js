/**
 * fetch-recipes.js
 * Downloads all Filipino recipes from the Hugging Face dataset and saves
 * them as a static JSON file for use in the Ulamify app.
 *
 * Run with: node scripts/fetch-recipes.js
 */

const fs = require("fs");
const path = require("path");
const https = require("https");

const DATASET = "joackimagno/FILIPINO_RECIPES_2K";
const PAGE_SIZE = 100;
const OUTPUT_PATH = path.join(__dirname, "../public/recipes.json");

function fetchPage(offset) {
  return new Promise((resolve, reject) => {
    const url = `https://datasets-server.huggingface.co/rows?dataset=${encodeURIComponent(
      DATASET
    )}&config=default&split=train&offset=${offset}&length=${PAGE_SIZE}`;

    https
      .get(url, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error("Failed to parse JSON: " + e.message));
          }
        });
      })
      .on("error", reject);
  });
}

async function main() {
  console.log("🍲 Ulamify Recipe Fetcher");
  console.log("========================");
  console.log(`Fetching recipes from: ${DATASET}`);

  // Get first page to determine total count
  const firstPage = await fetchPage(0);
  const totalRows = firstPage.num_rows_total;
  console.log(`Total recipes found: ${totalRows}`);

  const allRecipes = [];

  // Process first page
  firstPage.rows.forEach(({ row }) => allRecipes.push(normalizeRecipe(row)));
  console.log(`Page 1/${Math.ceil(totalRows / PAGE_SIZE)} done (${allRecipes.length} recipes)`);

  // Fetch remaining pages
  const totalPages = Math.ceil(totalRows / PAGE_SIZE);
  for (let page = 1; page < totalPages; page++) {
    const offset = page * PAGE_SIZE;
    const pageData = await fetchPage(offset);
    pageData.rows.forEach(({ row }) => allRecipes.push(normalizeRecipe(row)));
    console.log(`Page ${page + 1}/${totalPages} done (${allRecipes.length} recipes)`);

    // Small delay to be polite to the API
    await new Promise((r) => setTimeout(r, 200));
  }

  // Ensure output directory exists
  const outputDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Write JSON file
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(allRecipes, null, 2), "utf-8");

  console.log(`\n✅ Done! Saved ${allRecipes.length} recipes to ${OUTPUT_PATH}`);
}

function normalizeRecipe(row) {
  return {
    id: slugify(row.recipe_name),
    name: row.recipe_name,
    prepTime: row.prep_time || null,
    cookTime: row.cook_time || null,
    totalTime: row.total_time || null,
    servings: row.servings ? parseFloat(row.servings) : null,
    ingredients: row.ingredients
      ? row.ingredients.split("|").map((s) => s.trim()).filter(Boolean)
      : [],
    instructions: row.instructions
      ? row.instructions.split("|").map((s) => s.trim()).filter(Boolean)
      : [],
    ingredientNames: row.ingredient_names
      ? row.ingredient_names.split("|").map((s) => s.trim()).filter(Boolean)
      : [],
  };
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

main().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});
