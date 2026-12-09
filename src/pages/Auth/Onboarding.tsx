import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const OnboardingPage = lazy(() =>
  import("./OnboardingContent").then(({ Onboarding }) => ({ default: Onboarding }))
);

export default function Onboarding() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <OnboardingPage />
    </Suspense>
  );
}
