import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const ExperimentsPage = lazy(() =>
  import("./ExperimentsContent").then(({ Experiments }) => ({ default: Experiments }))
);

export default function Experiments() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <ExperimentsPage />
    </Suspense>
  );
}
