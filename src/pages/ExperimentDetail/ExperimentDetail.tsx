import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const ExperimentDetailPage = lazy(() =>
  import("./ExperimentDetailContent").then(({ ExperimentDetail }) => ({ default: ExperimentDetail }))
);

export default function ExperimentDetail() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <ExperimentDetailPage />
    </Suspense>
  );
}
