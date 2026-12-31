"use client";

import { RequireRole } from "@/components/RequireRole";
import { SpaceForm } from "@/components/SpaceForm";

export default function NewSpacePage() {
  return (
    <RequireRole role="host">
      <SpaceForm />
    </RequireRole>
  );
}
