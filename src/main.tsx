import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, MemoryRouter, Route, Routes } from "react-router";
import "./styles.css";
import "./game/game.css";
import { JobScreen } from "./game/ui/JobScreen";
import { Notebook } from "./game/ui/Notebook";
import { ProgressProvider } from "./game/ui/ProgressContext";
import { Shop } from "./game/ui/Shop";
import { LaptopDetail } from "./screens/LaptopDetail";
import { EditLaptop, NewLaptop } from "./screens/LaptopForm";
import { Laptops } from "./screens/Laptops";
import { NotFound } from "./screens/NotFound";
import { Safety } from "./screens/Safety";
import { Layout, applySavedTheme } from "./ui/Layout";

applySavedTheme();

// Hash links work on any static host. Inside a claude.ai page the address belongs to the host, so keep it in memory.
const Router = import.meta.env.MODE === "page" ? MemoryRouter : HashRouter;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <ProgressProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Shop />} />
          <Route path="job/:id" element={<JobScreen />} />
          <Route path="notebook" element={<Notebook />} />
          <Route path="laptops" element={<Laptops />} />
          <Route path="laptops/new" element={<NewLaptop />} />
          <Route path="laptops/:id" element={<LaptopDetail />} />
          <Route path="laptops/:id/edit" element={<EditLaptop />} />
          <Route path="safety" element={<Safety />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      </ProgressProvider>
    </Router>
  </StrictMode>,
);
