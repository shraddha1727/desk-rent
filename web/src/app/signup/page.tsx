import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Spinner } from "@/components/ui";

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
