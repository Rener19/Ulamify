import { MetadataRoute } from 'next'
import { getAllRecipes } from '@/lib/recipes'

export default function sitemap(): MetadataRoute.Sitemap {
  const recipes = getAllRecipes();
  
  const recipeUrls: MetadataRoute.Sitemap = recipes.map((recipe) => ({
    url: `https://ulamify.vercel.app/recipe/${recipe.id}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [
    {
      url: 'https://ulamify.vercel.app',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://ulamify.vercel.app/favorites',
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: 'https://ulamify.vercel.app/privacy',
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    ...recipeUrls
  ]
}
export const dynamic = 'force-static';
