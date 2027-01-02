import { Moon, Sun } from "lucide-react";
import { useState } from "react";

// The script in index.html reads the same name before the page is drawn.
const STORED = "theme";

type Theme = "light" | "dark";

function shown(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function show(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  // Set by the script in index.html, before there were styles. tokens.css decides from here.
  root.style.colorScheme = "";
  localStorage.setItem(STORED, theme);
}

/** Switches between light and dark mode. It is labelled with the mode it switches to. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(shown);
  const other = theme === "dark" ? "light" : "dark";
  const Icon = other === "dark" ? Moon : Sun;

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => {
        show(other);
        setTheme(other);
      }}
    >
      <Icon size={19} aria-hidden="true" />
      {other === "dark" ? "Dark mode" : "Light mode"}
    </button>
  );
}
