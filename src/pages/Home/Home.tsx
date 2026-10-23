import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const HomePage = lazy(() =>
  import("./HomeContent").then(({ Home }) => ({ default: Home }))
);

export default function Home() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <HomePage />
    </Suspense>
  );
}
