import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home/Home";
import PhysicsLab from "./pages/PhysicsLab/PhysicsLab";

import { useUIStore } from "./stores/uiStore";

function ThemeManager() {
  const theme = useUIStore(
    (state) => state.theme
  );

  useEffect(() => {
    document.documentElement.dataset.theme =
      theme;

    document.body.classList.toggle(
      "vertex-light",
      theme === "light"
    );
  }, [theme]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ThemeManager />

      <Routes>
        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/physics"
          element={<PhysicsLab />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;