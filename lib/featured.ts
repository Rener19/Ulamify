/**
 * Curated signature Filipino recipe IDs that have standalone indexable pages
 * at /recipe/[slug] and appear in /sitemap.xml.
 * Kept client-safe (no Node fs imports) so both Server and Client Components can import it.
 */
export const FEATURED_RECIPE_IDS = [
  "pork-adobo",
  "chicken-adobo",
  "pork-sinigang-sa-kamias",
  "pork-menudo",
  "kare-kare-tripas",
  "lechon-kawali",
  "pinoy-pork-sisig",
  "bistek-tagalog-recipe",
  "tinolang-manok",
  "bicol-express",
  "beef-caldereta",
  "pork-mechado-recipe",
  "chicken-afritada",
  "dinuguan",
  "pinakbet",
  "laing",
  "ginisang-monggo",
  "pancit-canton-recipe",
  "lumpiang-shanghai",
  "arroz-caldo",
  "bulalo",
  "nilagang-baka",
  "chicken-inasal",
  "homemade-pork-tocino",
  "tortang-talong",
] as const;

export const FEATURED_RECIPE_ID_SET = new Set<string>(FEATURED_RECIPE_IDS);
