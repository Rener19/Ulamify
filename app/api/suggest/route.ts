import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { getAllRecipes } from "@/lib/recipes";
import type { Recipe, AiSuggestion } from "@/lib/types";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ingredients } = body as { ingredients: string[] };

    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      return NextResponse.json(
        { error: "Please provide at least one ingredient." },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "AI service is not configured. Please add your GEMINI_API_KEY to .env.local." },
        { status: 503 }
      );
    }

    // Load dataset and find recipes that contain any of the user's ingredients
    const allRecipes = getAllRecipes();
    const userIngs = ingredients.map((i) => i.toLowerCase().trim());

    // Score recipes by how many user ingredients they match
    const scored = allRecipes.map((recipe: Recipe) => {
      const recipeIngs = recipe.ingredientNames.map((i) => i.toLowerCase());
      const matches = userIngs.filter((ui) =>
        recipeIngs.some((ri) => ri.includes(ui) || ui.includes(ri))
      ).length;
      return { recipe, matches };
    });

    // Take top 20 candidate recipes by ingredient match count
    const candidates = scored
      .filter((s) => s.matches > 0)
      .sort((a, b) => b.matches - a.matches)
      .slice(0, 20)
      .map((s) => s.recipe);

    // If we have few matches, include some popular ones for variety
    if (candidates.length < 5) {
      const popular = allRecipes
        .sort(() => Math.random() - 0.5)
        .slice(0, 10 - candidates.length);
      candidates.push(...popular);
    }

    // Build a concise dataset summary for Gemini
    const candidateSummary = candidates.slice(0, 15).map((r) => ({
      name: r.name,
      ingredientNames: r.ingredientNames,
      totalTime: r.totalTime,
    }));

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `You are a Filipino cuisine expert helping a Filipino user decide what ulam (dish) to cook.

The user has these ingredients available: ${userIngs.join(", ")}.

Here are some Filipino recipe candidates from our database:
${JSON.stringify(candidateSummary, null, 2)}

Based on the user's available ingredients, recommend the TOP 5 best matching recipes from the candidate list. 
For each recommendation:
1. Pick recipes where the user's ingredients are central (not just minor additions).
2. Briefly explain WHY it's a good match (1 sentence, conversational Filipino-friendly tone).
3. Note what key additional ingredients (if any) they might need.

Return ONLY a JSON array with this exact structure (no markdown, no explanation outside JSON):
[
  {
    "name": "exact recipe name from the list",
    "reason": "why this matches their ingredients",
    "missingIngredients": ["ingredient1", "ingredient2"]
  }
]`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    // Extract JSON from the response
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("Could not parse AI response");
    }

    const aiSuggestions: AiSuggestion[] = JSON.parse(jsonMatch[0]);

    // Map AI suggestions back to full recipe objects
    const suggestedRecipes = aiSuggestions
      .map((sug) => {
        const recipe = allRecipes.find(
          (r) => r.name.toLowerCase() === sug.name.toLowerCase()
        );
        if (!recipe) return null;
        return {
          ...recipe,
          aiReason: sug.reason,
          missingIngredients: sug.missingIngredients,
        };
      })
      .filter(Boolean);

    return NextResponse.json({ recipes: suggestedRecipes });
  } catch (err) {
    console.error("AI suggest error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
