import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Ulamify — Discover Your Next Filipino Dish",
  description:
    "AI-powered Filipino recipe discovery. Get daily ulam suggestions, find recipes based on ingredients you already have, and explore 2,000+ authentic Filipino dishes.",
  keywords: "Filipino food, ulam, recipe, Filipino cuisine, cooking, ingredients",
  openGraph: {
    title: "Ulamify — Discover Your Next Filipino Dish",
    description:
      "AI-powered Filipino recipe discovery. Daily ulam suggestions and ingredient-based recipe finder.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="google-site-verification" content="XuNs-hMc3r4D_CsdmDYPfxU1kgiULKOGETrkk6vo-eI" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#c1603a" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#1e1410" media="(prefers-color-scheme: dark)" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "Ulamify",
              "url": "https://ulamify.vercel.app/",
              "description": "AI-powered Filipino recipe discovery. Get daily ulam suggestions and find recipes based on ingredients you already have.",
              "potentialAction": {
                "@type": "SearchAction",
                "target": "https://ulamify.vercel.app/?q={search_term_string}",
                "query-input": "required name=search_term_string"
              }
            })
          }}
        />
      </head>
      <body>
        <ThemeProvider>
          <Navbar />
          <main>{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
