import { useEffect } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";

import Home from "./pages/Home/Home";
import PhysicsLab from "./pages/PhysicsLab/PhysicsLab";
import Physics from "./pages/Physics/Physics";
import Experiments from "./pages/Experiments/Experiments";
import ExperimentDetail from "./pages/ExperimentDetail/ExperimentDetail";
import Welcome from "./pages/Auth/Welcome";
import Login from "./pages/Auth/Login";
import Signup from "./pages/Auth/Signup";
import Onboarding from "./pages/Auth/Onboarding";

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
          element={<Physics />}
        />
        <Route
          path="/physics/experiments"
          element={<Experiments />}
        />
        <Route
          path="/physics/experiments/:experimentId"
          element={<ExperimentDetail />}
        />
        <Route
          path="/physics/lab"
          element={<PhysicsLab />}
        />

        <Route
          path="/auth"
          element={<Welcome />}
        />

        <Route
          path="/welcome"
          element={<Welcome />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/signup"
          element={<Signup />}
        />

        <Route
          path="/onboarding"
          element={<Onboarding />}
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;