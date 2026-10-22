import { lazy, Suspense } from "react";
import PageLoadingFallback from "../PageLoadingFallback";

const LoginPage = lazy(() =>
  import("./LoginContent").then(({ Login }) => ({ default: Login }))
);

export default function Login() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <LoginPage />
    </Suspense>
  );
}
