import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { getAllRecipes } from "@/lib/recipes";
import { fisherYatesShuffle } from "@/lib/utils";
import type { Recipe } from "@/lib/types";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const ALLOWED_ORIGINS = new Set([
  "https://ulamify.vercel.app",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function getCorsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin");
  const allowedOrigin =
    origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://ulamify.vercel.app";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

// Basic in-memory rate limiter (resets on server restart/cold start)
const globalForRateLimit = global as unknown as {
  rateLimit: Map<string, { count: number; timestamp: number }>;
};
const rateLimit =
  globalForRateLimit.rateLimit ||
  new Map<string, { count: number; timestamp: number }>();
if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.rateLimit = rateLimit;
}

const RATE_LIMIT_MAX = 30; // 30 requests
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // per 1 minute

export async function POST(req: NextRequest) {
  const corsHeaders = getCorsHeaders(req);

  try {
    // 1. RATE LIMITING
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip")?.trim() ||
      "unknown";
    const now = Date.now();

    if (rateLimit.size > 500) {
      for (const [key, entry] of rateLimit.entries()) {
        if (now - entry.timestamp >= RATE_LIMIT_WINDOW_MS) {
          rateLimit.delete(key);
        }
      }
    }

    const userRate = rateLimit.get(ip);

    if (userRate && now - userRate.timestamp < RATE_LIMIT_WINDOW_MS) {
      if (userRate.count >= RATE_LIMIT_MAX) {
        return NextResponse.json(
          { error: "Too many requests. Please wait a minute before trying again." },
          { status: 429, headers: corsHeaders }
        );
      }
      userRate.count++;
    } else {
      rateLimit.set(ip, { count: 1, timestamp: now });
    }

    // 2. INPUT VALIDATION & SANITIZATION
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400, headers: corsHeaders }
      );
    }

    const ingredients =
      body && typeof body === "object" && "ingredients" in body
        ? (body as { ingredients: unknown }).ingredients
        : undefined;

    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      return NextResponse.json(
        { error: "Please provide at least one ingredient." },
        { status: 400, headers: corsHeaders }
      );
    }
    if (ingredients.length > 10) {
      return NextResponse.json(
        { error: "Please provide no more than 10 ingredients." },
        { status: 400, headers: corsHeaders }
      );
    }

    const userIngs = Array.from(
      new Set(
        ingredients
          .filter((i): i is string => typeof i === "string")
          .map((i) => i.replace(/[\r\n\t]+/g, " ").trim().toLowerCase())
          .filter((i) => i.length > 0 && i.length < 50)
      )
    );

    if (userIngs.length === 0) {
      return NextResponse.json(
        { error: "Invalid ingredients provided." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            "AI service is not configured. Please add your GEMINI_API_KEY to .env.local.",
        },
        { status: 503, headers: corsHeaders }
      );
    }

    // Load dataset and find matching recipes
    const allRecipes = getAllRecipes();
    const byId = new Map(allRecipes.map((r) => [r.id, r]));
    const byName = new Map(allRecipes.map((r) => [r.name.toLowerCase(), r]));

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
      const candidateIds = new Set(candidates.map((c) => c.id));
      const popular = fisherYatesShuffle(
        allRecipes.filter((r) => !candidateIds.has(r.id))
      ).slice(0, 10 - candidates.length);
      candidates.push(...popular);
    }

    // Only send the absolute bare minimum to save tokens and speed up inference
    const candidateSummary = candidates.slice(0, 20).map((r) => ({
      id: r.id,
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

OUTPUT FORMAT CRITICAL: You must return exactly 8 lines of output. Each line must be a valid JSON object containing the exact candidate "id" and "name". Do NOT wrap in an array. Do NOT use markdown code blocks. Just 8 lines of raw JSON objects separated by newlines.
Example format:
{"id": "recipe-id-1", "name": "Recipe Name 1", "reason": "...", "missingIngredients": ["a"]}
{"id": "recipe-id-2", "name": "Recipe Name 2", "reason": "...", "missingIngredients": ["b"]}`;

    // 5. INITIATE STREAM
    const resultStream = await model.generateContentStream(prompt);
    const emittedIds = new Set<string>();
    const encoder = new TextEncoder();

    const processLine = (
      rawLine: string,
      controller: ReadableStreamDefaultController<Uint8Array>
    ) => {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith("```")) return;

      const startIdx = trimmed.indexOf("{");
      const endIdx = trimmed.lastIndexOf("}");
      if (startIdx === -1 || endIdx <= startIdx) return;

      const jsonSlice = trimmed.slice(startIdx, endIdx + 1);
      try {
        const sug = JSON.parse(jsonSlice) as {
          id?: unknown;
          name?: unknown;
          reason?: unknown;
          missingIngredients?: unknown;
        };
        const recipe =
          (typeof sug.id === "string" ? byId.get(sug.id) : undefined) ||
          (typeof sug.name === "string"
            ? byName.get(sug.name.toLowerCase())
            : undefined);

        if (recipe && !emittedIds.has(recipe.id)) {
          emittedIds.add(recipe.id);
          const aiRecipe = {
            ...recipe,
            aiReason: typeof sug.reason === "string" ? sug.reason : undefined,
            missingIngredients: Array.isArray(sug.missingIngredients)
              ? sug.missingIngredients.filter((m): m is string => typeof m === "string")
              : [],
          };
          controller.enqueue(encoder.encode(JSON.stringify(aiRecipe) + "\n"));
        }
      } catch {
        // Ignore malformed/partial JSON lines
      }
    };

    // Create a ReadableStream to stream the full recipe objects directly to the client
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = "";
        try {
          for await (const chunk of resultStream.stream) {
            buffer += chunk.text();
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              processLine(line, controller);
            }
          }

          if (buffer.trim()) {
            processLine(buffer, controller);
          }

          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("AI suggest error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    headers: getCorsHeaders(req),
  });
}
