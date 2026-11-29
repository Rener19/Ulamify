import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display-loaded",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body-loaded",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#c1603a" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1410" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://ulamify.vercel.app"),
  title: "Ulamify — Discover Your Next Filipino Dish",
  description:
    "AI-powered Filipino recipe discovery. Get daily ulam suggestions, find recipes based on ingredients you already have, and explore 1,885+ authentic Filipino dishes.",
  keywords: "Filipino food, ulam, recipe, Filipino cuisine, cooking, ingredients",
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "XuNs-hMc3r4D_CsdmDYPfxU1kgiULKOGETrkk6vo-eI",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ulamify",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
  openGraph: {
    title: "Ulamify — Discover Your Next Filipino Dish",
    description:
      "AI-powered Filipino recipe discovery. Daily ulam suggestions and ingredient-based recipe finder.",
    type: "website",
    images: [
      {
        url: "/feature-graphic-1024.png",
        width: 1024,
        height: 500,
        alt: "Ulamify — Filipino Recipe Discovery",
      },
    ],
  },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("ulamify_theme");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t);}else if(window.matchMedia("(prefers-color-scheme: dark)").matches){document.documentElement.setAttribute("data-theme","dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Ulamify",
              url: "https://ulamify.vercel.app/",
              description:
                "AI-powered Filipino recipe discovery. Get daily ulam suggestions and find recipes based on ingredients you already have.",
              potentialAction: {
                "@type": "SearchAction",
                target: "https://ulamify.vercel.app/?q={search_term_string}",
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
      </head>
      <body>
        <ThemeProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
