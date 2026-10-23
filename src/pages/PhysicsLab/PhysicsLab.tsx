import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const PhysicsLabPage = lazy(() =>
  import("./PhysicsLabContent").then(({ PhysicsLab }) => ({ default: PhysicsLab }))
);

export default function PhysicsLab() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <PhysicsLabPage />
    </Suspense>
  );
}
