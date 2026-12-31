"use client";

import { useSyncExternalStore } from "react";
import { istDate } from "./format";

const subscribe = () => () => {};

/** Today's date (YYYY-MM-DD, IST), read on the client only so prerendering stays deterministic. */
export function useToday() {
  return useSyncExternalStore(subscribe, () => istDate(), () => undefined);
}
