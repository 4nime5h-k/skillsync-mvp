"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type ThemePreset = "dark" | "light" | "nord" | "tokyo" | "dracula" | "solarized";
export type UiStylePreset = "crisp" | "glass" | "brutal";

export const THEME_OPTIONS: Array<{ id: ThemePreset; label: string; isDark: boolean; swatch: string }> = [
  { id: "dark", label: "Linear Dark", isDark: true, swatch: "#08090A" },
  { id: "light", label: "Attio Light", isDark: false, swatch: "#FFFFFF" },
  { id: "nord", label: "Midnight Nord", isDark: true, swatch: "#88C0D0" },
  { id: "tokyo", label: "Tokyo Night", isDark: true, swatch: "#7AA2F7" },
  { id: "dracula", label: "Dracula Velvet", isDark: true, swatch: "#BD93F9" },
  { id: "solarized", label: "Solarized Warm", isDark: false, swatch: "#FDF6E3" },
];

export const UI_STYLE_OPTIONS: Array<{ id: UiStylePreset; label: string }> = [
  { id: "crisp", label: "Crisp 1px" },
  { id: "glass", label: "Soft Glass" },
  { id: "brutal", label: "Sharp Contrast" },
];

const ALL_THEME_CLASSES = ["dark", "theme-nord", "theme-tokyo", "theme-dracula", "theme-solarized"];

function applyDomTheme(preset: ThemePreset, uiStyle: UiStylePreset) {
  const root = document.documentElement;
  ALL_THEME_CLASSES.forEach((cls) => root.classList.remove(cls));
  const opt = THEME_OPTIONS.find((t) => t.id === preset) || THEME_OPTIONS[0];
  if (opt.isDark) root.classList.add("dark");
  if (preset !== "dark" && preset !== "light") {
    root.classList.add(`theme-${preset}`);
  }
  root.setAttribute("data-ui-style", uiStyle);
}

interface ThemeContextValue {
  theme: "dark" | "light";
  themePreset: ThemePreset;
  uiStyle: UiStylePreset;
  toggleTheme: () => void;
  setThemePreset: (preset: ThemePreset) => void;
  setUiStyle: (style: UiStylePreset) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  themePreset: "dark",
  uiStyle: "crisp",
  toggleTheme: () => {},
  setThemePreset: () => {},
  setUiStyle: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themePreset, setThemePresetState] = useState<ThemePreset>("dark");
  const [uiStyle, setUiStyleState] = useState<UiStylePreset>("crisp");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("skillsync-theme") as ThemePreset | null;
    const savedStyle = window.localStorage.getItem("skillsync-ui-style") as UiStylePreset | null;
    const validTheme: ThemePreset =
      savedTheme && THEME_OPTIONS.some((t) => t.id === savedTheme) ? savedTheme : "dark";
    const validStyle: UiStylePreset =
      savedStyle && UI_STYLE_OPTIONS.some((s) => s.id === savedStyle) ? savedStyle : "crisp";

    applyDomTheme(validTheme, validStyle);
    queueMicrotask(() => {
      setThemePresetState(validTheme);
      setUiStyleState(validStyle);
    });
  }, []);

  const setThemePreset = (preset: ThemePreset) => {
    window.localStorage.setItem("skillsync-theme", preset);
    setThemePresetState(preset);
    applyDomTheme(preset, uiStyle);
  };

  const setUiStyle = (style: UiStylePreset) => {
    window.localStorage.setItem("skillsync-ui-style", style);
    setUiStyleState(style);
    applyDomTheme(themePreset, style);
  };

  const toggleTheme = () => {
    const current = THEME_OPTIONS.find((t) => t.id === themePreset);
    const next: ThemePreset = current?.isDark ? "light" : "dark";
    setThemePreset(next);
  };

  const isDark = THEME_OPTIONS.find((t) => t.id === themePreset)?.isDark ?? true;

  return (
    <ThemeContext.Provider
      value={{
        theme: isDark ? "dark" : "light",
        themePreset,
        uiStyle,
        toggleTheme,
        setThemePreset,
        setUiStyle,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
