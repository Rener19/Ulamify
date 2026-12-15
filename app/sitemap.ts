import { MetadataRoute } from "next";
import { getFeaturedRecipes } from "@/lib/recipes";

export default function sitemap(): MetadataRoute.Sitemap {
  const featured = getFeaturedRecipes();

  const recipeUrls: MetadataRoute.Sitemap = featured.map((recipe) => ({
    url: `https://ulamify.vercel.app/recipe/${recipe.id}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    {
      url: "https://ulamify.vercel.app/",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...recipeUrls,
    {
      url: "https://ulamify.vercel.app/privacy",
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}

export const dynamic = "force-static";
