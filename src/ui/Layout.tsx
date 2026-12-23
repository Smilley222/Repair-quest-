import { useState } from "react";
import { NavLink, Outlet } from "react-router";

type Theme = "dark" | "light";
const themeKey = "repair-quest-theme";

function readTheme(): Theme {
  try {
    return localStorage.getItem(themeKey) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function applySavedTheme() {
  document.documentElement.dataset.theme = readTheme();
}

export function Layout() {
  const [theme, setTheme] = useState(readTheme);
  const next = theme === "dark" ? "light" : "dark";

  const switchTheme = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // The choice still applies until the page closes.
    }
    setTheme(next);
  };

  return (
    <>
      <header className="site-head">
        <p className="brand">Repair Quest</p>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Laptops
          </NavLink>
          <NavLink to="/safety">Safety</NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-foot">
        <button type="button" className="button plain" onClick={switchTheme}>
          Use {next} theme
        </button>
      </footer>
    </>
  );
}
