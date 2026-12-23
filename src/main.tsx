import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Route, Routes } from "react-router";
import { LaptopDetail } from "./screens/LaptopDetail";
import { EditLaptop, NewLaptop } from "./screens/LaptopForm";
import { Laptops } from "./screens/Laptops";
import { NotFound } from "./screens/NotFound";
import { Safety } from "./screens/Safety";
import "./styles.css";
import { Layout, applySavedTheme } from "./ui/Layout";

applySavedTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Hash links work on any static host without server rules. */}
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Laptops />} />
          <Route path="laptops/new" element={<NewLaptop />} />
          <Route path="laptops/:id" element={<LaptopDetail />} />
          <Route path="laptops/:id/edit" element={<EditLaptop />} />
          <Route path="safety" element={<Safety />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  </StrictMode>,
);
