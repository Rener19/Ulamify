/**
 * A seeded random number generator (Mulberry32).
 * Returns a function that generates a random number between 0 and 1.
 */
export function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shuffles an array deterministically based on a given seed.
 * Does not mutate the original array.
 */
export function seededShuffle<T>(array: T[], seed: number): T[] {
  const random = mulberry32(seed);
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Unbiased non-mutating Fisher-Yates shuffle.
 */
export function fisherYatesShuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Parses human-readable duration strings (e.g. "1 hour 20 minutes", "5 days d", "120 mins")
 * into normalized ISO 8601 duration strings (e.g. "PT1H20M", "P5D", "PT2H") for Schema.org JSON-LD.
 */
export function parseDurationToIso8601(raw: string | null | undefined): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;

  let totalMinutes = 0;

  for (const m of raw.matchAll(/(\d+)\s*(?:days?|d(?![a-z]))/gi)) {
    totalMinutes += Number(m[1]) * 1440;
  }
  for (const m of raw.matchAll(/(\d+)\s*(?:hours?|hrs?|h(?![a-z]))/gi)) {
    totalMinutes += Number(m[1]) * 60;
  }
  for (const m of raw.matchAll(/(\d+)\s*(?:minutes?|mins?|m(?![a-z]))/gi)) {
    totalMinutes += Number(m[1]);
  }

  if (totalMinutes <= 0) return undefined;

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const datePart = days > 0 ? `${days}D` : "";
  const timePart = `${hours > 0 ? `${hours}H` : ""}${minutes > 0 ? `${minutes}M` : ""}`;

  return `P${datePart}${timePart ? `T${timePart}` : ""}`;
}
