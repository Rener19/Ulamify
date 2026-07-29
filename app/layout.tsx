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
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#c1603a" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#1e1410" media="(prefers-color-scheme: dark)" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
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
