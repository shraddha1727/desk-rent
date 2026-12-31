import { Suspense } from "react";
import { EditSpaceView } from "@/components/EditSpaceView";
import { Spinner } from "@/components/ui";

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <EditSpaceView />
    </Suspense>
  );
}
