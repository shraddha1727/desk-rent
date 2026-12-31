"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Space } from "@/lib/types";
import { RequireRole } from "./RequireRole";
import { SpaceForm } from "./SpaceForm";
import { ErrorBox, Spinner } from "./ui";

export function EditSpaceView() {
  const { id } = useParams<{ id: string }>();
  const [space, setSpace] = useState<Space | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<{ space: Space }>(`/spaces/${id}`)
      .then((r) => setSpace(r.space))
      .catch((e) => setError(e.message));
  }, [id]);
  return (
    <RequireRole role="host">
      {error ? <div className="mx-auto max-w-3xl p-10"><ErrorBox message={error} /></div> : space ? <SpaceForm space={space} /> : <Spinner />}
    </RequireRole>
  );
}
