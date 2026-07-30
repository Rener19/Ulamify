import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { getAllRecipes } from "@/lib/recipes";
import type { Recipe } from "@/lib/types";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Basic in-memory rate limiter (resets on server restart/cold start)
const globalForRateLimit = global as unknown as { rateLimit: Map<string, { count: number; timestamp: number }> };
const rateLimit = globalForRateLimit.rateLimit || new Map<string, { count: number; timestamp: number }>();
if (process.env.NODE_ENV !== "production") globalForRateLimit.rateLimit = rateLimit;

const RATE_LIMIT_MAX = 30; // 30 requests
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // per 1 minute

export async function POST(req: NextRequest) {
  try {
    // 1. RATE LIMITING
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const now = Date.now();
    const userRate = rateLimit.get(ip);

    if (userRate && now - userRate.timestamp < RATE_LIMIT_WINDOW_MS) {
      if (userRate.count >= RATE_LIMIT_MAX) {
        return NextResponse.json(
          { error: "Too many requests. Please wait a minute before trying again." },
          { status: 429 }
        );
      }
      userRate.count++;
    } else {
      rateLimit.set(ip, { count: 1, timestamp: now });
    }

    // 2. INPUT VALIDATION
    const body = await req.json();
    const { ingredients } = body as { ingredients: string[] };

    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      return NextResponse.json({ error: "Please provide at least one ingredient." }, { status: 400 });
    }
    if (ingredients.length > 10) {
      return NextResponse.json({ error: "Please provide no more than 10 ingredients." }, { status: 400 });
    }

    const userIngs = ingredients
      .filter((i) => typeof i === "string" && i.length > 0 && i.length < 50)
      .map((i) => i.toLowerCase().trim());

    if (userIngs.length === 0) {
      return NextResponse.json({ error: "Invalid ingredients provided." }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "AI service is not configured. Please add your GEMINI_API_KEY to .env.local." },
        { status: 503 }
      );
    }

    // Load dataset and find matching recipes
    const allRecipes = getAllRecipes();

    // Score recipes by how many user ingredients they match
    const scored = allRecipes.map((recipe: Recipe) => {
      const recipeIngs = recipe.ingredientNames.map((i) => i.toLowerCase());
      const matches = userIngs.filter((ui) =>
        recipeIngs.some((ri) => ri.includes(ui) || ui.includes(ri))
      ).length;
      return { recipe, matches };
    });

    // 3. PROMPT MINIFICATION
    // Take top 20 candidate recipes by ingredient match count
    const candidates = scored
      .filter((s) => s.matches > 0)
      .sort((a, b) => b.matches - a.matches)
      .slice(0, 20)
      .map((s) => s.recipe);

    if (candidates.length < 5) {
      const popular = allRecipes.sort(() => Math.random() - 0.5).slice(0, 10 - candidates.length);
      candidates.push(...popular);
    }

    // Only send the absolute bare minimum to save tokens and speed up inference
    const candidateSummary = candidates.slice(0, 20).map((r) => ({
      name: r.name,
      ingredients: r.ingredientNames,
    }));

    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

    // 4. STREAMING JSONL PROMPT
    const prompt = `You are a Filipino cuisine expert. User ingredients: ${userIngs.join(", ")}.
Candidates:
${JSON.stringify(candidateSummary)}

Pick the TOP 8 best matching recipes from the candidates.
For each, explain WHY it matches in 1 conversational Filipino-friendly sentence, and list missing ingredients.

OUTPUT FORMAT CRITICAL: You must return exactly 8 lines of output. Each line must be a valid JSON object. Do NOT wrap in an array. Do NOT use markdown code blocks. Just 8 lines of raw JSON objects separated by newlines.
Example format:
{"name": "Recipe Name 1", "reason": "...", "missingIngredients": ["a"]}
{"name": "Recipe Name 2", "reason": "...", "missingIngredients": ["b"]}`;

    // 5. INITIATE STREAM
    const resultStream = await model.generateContentStream(prompt);

    // Create a ReadableStream to stream the full recipe objects directly to the client
    const stream = new ReadableStream({
      async start(controller) {
        let buffer = "";
        try {
          for await (const chunk of resultStream.stream) {
            buffer += chunk.text();
            
            // Find complete JSON objects from Gemini's output
            const matches = buffer.match(/\{[^{}]+\}/g);
            if (matches) {
              for (const match of matches) {
                try {
                  const sug = JSON.parse(match);
                  const recipe = allRecipes.find((r) => r.name.toLowerCase() === sug.name.toLowerCase());
                  if (recipe) {
                    const aiRecipe = {
                      ...recipe,
                      aiReason: sug.reason,
                      missingIngredients: sug.missingIngredients || [],
                    };
                    // Stream the FULL recipe object to the frontend as a JSON string + newline
                    controller.enqueue(new TextEncoder().encode(JSON.stringify(aiRecipe) + "\n"));
                  }
                } catch (e) {
                  // Ignore partial json parse errors
                }
              }
              // Remove the processed matches from the buffer
              buffer = buffer.replace(/\{[^{}]+\}/g, "");
            }
          }
          controller.close();
        } catch (e) {
          controller.error(e);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  } catch (err) {
    console.error("AI suggest error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { 
        status: 500,
        headers: { "Access-Control-Allow-Origin": "*" }
      }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
