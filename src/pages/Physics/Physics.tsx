import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const PhysicsPage = lazy(() =>
  import("./PhysicsContent").then(({ Physics }) => ({ default: Physics }))
);

export default function Physics() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <PhysicsPage />
    </Suspense>
  );
}
