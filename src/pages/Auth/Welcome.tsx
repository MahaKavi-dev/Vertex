import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const WelcomePage = lazy(() =>
  import("./WelcomeContent").then(({ Welcome }) => ({ default: Welcome }))
);

export default function Welcome() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <WelcomePage />
    </Suspense>
  );
}
