"use client";

import { IconMoon, IconSun } from "@tabler/icons-react";
import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = "immocalc-theme";
const LEGACY_THEME_STORAGE_KEY = "immocow-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

function getPreferredTheme(): Theme {
  if (typeof window === "undefined") return "light";

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    ?? window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
  if (storedTheme === "light" || storedTheme === "dark") return storedTheme;

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getPreferredTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
    root.style.colorScheme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme: () => setTheme((current) => (current === "light" ? "dark" : "light")),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const targetTheme = theme === "light" ? "Dunkel" : "Hell";

  return (
    <button
      type="button"
      className={`ic-btn ic-btn--ghost${compact ? " ic-btn--icon" : ""}`}
      onClick={toggleTheme}
      aria-label={`${targetTheme}modus aktivieren`}
      title={`${targetTheme}modus aktivieren`}
    >
      <span className="ic-swap" data-state={theme === "light" ? "a" : "b"} aria-hidden="true">
        <IconMoon size={18} stroke={1.75} />
        <IconSun size={18} stroke={1.75} />
      </span>
      {!compact && <span suppressHydrationWarning>{targetTheme}modus</span>}
    </button>
  );
}
