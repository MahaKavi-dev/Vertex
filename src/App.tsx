import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";

import PageLoadingFallback from "./pages/PageLoadingFallback";
const Home = lazy(() => import("./pages/Home/Home"));
const PhysicsLab = lazy(() => import("./pages/PhysicsLab/PhysicsLab"));
const Physics = lazy(() => import("./pages/Physics/Physics"));
const Experiments = lazy(() => import("./pages/Experiments/Experiments"));
const ExperimentDetail = lazy(() => import("./pages/ExperimentDetail/ExperimentDetail"));
const Welcome = lazy(() => import("./pages/Auth/Welcome"));
const Login = lazy(() => import("./pages/Auth/Login"));
const Signup = lazy(() => import("./pages/Auth/Signup"));
const Onboarding = lazy(() => import("./pages/Auth/Onboarding"));
const Sandbox = lazy(() => import("./pages/Sandbox/Sandbox"));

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

      <Suspense fallback={<PageLoadingFallback />}><Routes>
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
        <Route path="/physics/sandbox" element={<Sandbox />} />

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
      </Routes></Suspense>
    </BrowserRouter>
  );
}

export default App;
