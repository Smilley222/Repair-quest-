import { useLayoutEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";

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

  // The game has one fixed look; the record pages follow the chosen theme.
  const { pathname } = useLocation();
  const inGame = pathname === "/" || pathname === "/notebook" || pathname.startsWith("/job/");
  useLayoutEffect(() => {
    document.body.classList.toggle("game", inGame);
  }, [inGame]);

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
        <nav aria-label="Main">
          <NavLink to="/" end>
            Shop
          </NavLink>
          <NavLink to="/notebook">Notebook</NavLink>
          <NavLink to="/laptops">My laptops</NavLink>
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
