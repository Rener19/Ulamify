"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { Preferences } from "@capacitor/preferences";

type Theme = "light" | "dark";

const THEME_KEY = "ulamify_theme";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    Preferences.get({ key: THEME_KEY })
      .then(({ value }) => {
        if (cancelled) return;
        let resolved: Theme | null =
          value === "dark" || value === "light" ? value : null;

        if (!resolved && typeof window !== "undefined") {
          const local = localStorage.getItem(THEME_KEY);
          if (local === "dark" || local === "light") {
            resolved = local;
            Preferences.set({ key: THEME_KEY, value: local }).catch(() => {});
          } else {
            resolved = window.matchMedia("(prefers-color-scheme: dark)").matches
              ? "dark"
              : "light";
          }
        }

        if (resolved) {
          setTheme(resolved);
          document.documentElement.setAttribute("data-theme", resolved);
          try {
            localStorage.setItem(THEME_KEY, resolved);
          } catch {
            // Ignore storage errors
          }
        }
      })
      .catch(() => {
        // Fallback if Preferences is unavailable
      });

    return () => {
      cancelled = true;
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = useCallback(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
    }
    document.documentElement.classList.add("theme-transitioning");
    transitionTimerRef.current = setTimeout(() => {
      document.documentElement.classList.remove("theme-transitioning");
    }, 400);

    setTheme((prev) => {
      const next: Theme = prev === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage errors
      }
      Preferences.set({ key: THEME_KEY, value: next }).catch(() => {});
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
