import { Suspense } from "react";
import { SpaceDetailView } from "@/components/SpaceDetailView";
import { Spinner } from "@/components/ui";

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <SpaceDetailView />
    </Suspense>
  );
}
