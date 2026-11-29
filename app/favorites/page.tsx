import type { Metadata } from "next";
import { FavoritesClient } from "@/components/FavoritesClient";

export const metadata: Metadata = {
  title: "My Favorites — Ulamify",
  description: "Your saved Filipino recipes.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/favorites",
  },
};

export default function FavoritesPage() {
  return <FavoritesClient />;
}
