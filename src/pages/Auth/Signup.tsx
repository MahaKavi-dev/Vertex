import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const SignupPage = lazy(() =>
  import("./SignupContent").then(({ Signup }) => ({ default: Signup }))
);

export default function Signup() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <SignupPage />
    </Suspense>
  );
}
