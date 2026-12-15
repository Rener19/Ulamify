import { getDailyRecipe, getFeaturedRecipes } from "@/lib/recipes";
import { HomeClient } from "@/components/HomeClient";
import type { Recipe } from "@/lib/types";

const HOME_FAQS = [
  {
    question: "What is Ulamify?",
    answer:
      "Ulamify is a free AI-powered Filipino recipe discovery app that helps you decide what ulam to cook based on the ingredients already in your kitchen, featuring over 1,885 authentic Filipino dishes.",
  },
  {
    question: "How does the AI ingredient matcher work?",
    answer:
      "Enter up to 10 ingredients from your fridge or pantry—such as chicken, pork, garlic, soy sauce, or coconut milk—and Ulamify ranks matching Filipino recipes and streams personalized recommendations with missing-ingredient notes.",
  },
  {
    question: "Is Ulamify free and does it require an account?",
    answer:
      "Yes, Ulamify is completely free to use with no sign-up or account required. Your saved favorite recipes and theme preferences are stored locally on your device.",
  },
  {
    question: "Can I use Ulamify on Android?",
    answer:
      "Yes. Ulamify works on both desktop and mobile web browsers and is also packaged as an Android app with offline browsing and saved favorites.",
  },
];

export default function HomePage() {
  const dailyRecipe = getDailyRecipe() as Recipe;
  const browseRecipes = getFeaturedRecipes()
    .filter((r) => r.id !== dailyRecipe.id)
    .slice(0, 16);

  const softwareAppSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Ulamify",
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web, Android",
    url: "https://ulamify.vercel.app/",
    image: "https://ulamify.vercel.app/feature-graphic-1024.png",
    description:
      "AI-powered Filipino recipe discovery app that matches ingredients in your kitchen to 1,885+ authentic Filipino dishes.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "PHP",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <HomeClient dailyRecipe={dailyRecipe} initialRecipes={browseRecipes} />
    </>
  );
}
