"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { AMENITY_LABELS, CITIES, TYPE_LABELS } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import type { BookingType, Space } from "@/lib/types";
import { SpaceCard } from "./SpaceCard";
import { ErrorBox, Spinner } from "./ui";

type Filters = {
  city: string;
  area: string;
  type: string;
  bookingType: BookingType;
  date: string;
  startTime: string;
  endTime: string;
  minPrice: string;
  maxPrice: string;
  minWifi: string;
  amenities: string[];
  secure: boolean;
  verified: boolean;
  sort: string;
};

function fromParams(p: URLSearchParams): Filters {
  return {
    city: p.get("city") ?? "",
    area: p.get("area") ?? "",
    type: p.get("type") ?? "",
    bookingType: (p.get("bookingType") as BookingType) || "daily",
    date: p.get("date") ?? "",
    startTime: p.get("startTime") ?? "",
    endTime: p.get("endTime") ?? "",
    minPrice: p.get("minPrice") ?? "",
    maxPrice: p.get("maxPrice") ?? "",
    minWifi: p.get("minWifi") ?? "",
    amenities: (p.get("amenities") ?? "").split(",").filter(Boolean),
    secure: p.get("secure") === "true",
    verified: p.get("verified") === "true",
    sort: p.get("sort") ?? "recommended",
  };
}

function toQuery(f: Filters) {
  const q = new URLSearchParams();
  const set = (k: string, v: string) => v && q.set(k, v);
  set("city", f.city);
  set("area", f.area);
  set("type", f.type);
  q.set("bookingType", f.bookingType);
  set("date", f.date);
  if (f.bookingType === "hourly" && f.date) {
    set("startTime", f.startTime);
    set("endTime", f.endTime);
  }
  set("minPrice", f.minPrice);
  set("maxPrice", f.maxPrice);
  set("minWifi", f.minWifi);
  if (f.amenities.length) q.set("amenities", f.amenities.join(","));
  if (f.secure) q.set("secure", "true");
  if (f.verified) q.set("verified", "true");
  if (f.sort !== "recommended") q.set("sort", f.sort);
  return q.toString();
}

export function SearchView() {
  const params = useSearchParams();
  const router = useRouter();
  const [f, setF] = useState<Filters>(() => fromParams(params));
  const [spaces, setSpaces] = useState<Space[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const qs = params.toString();
  const today = useToday();

  useEffect(() => {
    const current = fromParams(new URLSearchParams(qs));
    setF(current);
    setSpaces(null);
    setError(null);
    api<{ spaces: Space[] }>(`/spaces?${toQuery(current)}`)
      .then((r) => setSpaces(r.spaces))
      .catch((e) => {
        setError(e.message);
        setSpaces([]);
      });
  }, [qs]);

  const apply = (next: Partial<Filters>) => {
    const merged = { ...f, ...next };
    setF(merged);
    router.replace(`/search?${toQuery(merged)}`, { scroll: false });
  };

  const unit = f.bookingType === "hourly" ? "hour" : f.bookingType === "monthly" ? "month" : "day";

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[290px_1fr]">
      <aside className="card h-fit space-y-5 p-5 lg:sticky lg:top-24">
        <div>
          <label className="label">City</label>
          <select className="input" value={f.city} onChange={(e) => apply({ city: e.target.value })}>
            <option value="">All cities</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Area / neighbourhood</label>
          <input
            className="input"
            placeholder="e.g. Koramangala"
            value={f.area}
            onChange={(e) => setF({ ...f, area: e.target.value })}
            onBlur={() => apply({})}
            onKeyDown={(e) => e.key === "Enter" && apply({})}
          />
        </div>
        <div>
          <label className="label">Book by</label>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            {(["hourly", "daily", "monthly"] as BookingType[]).map((bt) => (
              <button
                key={bt}
                onClick={() => apply({ bookingType: bt })}
                className={`rounded-md py-1.5 text-sm font-medium capitalize ${f.bookingType === bt ? "bg-white text-teal-800 shadow-sm" : "text-slate-500"}`}
              >
                {bt === "hourly" ? "Hour" : bt === "daily" ? "Day" : "Month"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">{f.bookingType === "hourly" ? "Date" : "Start date"} (shows only free spaces)</label>
          <input type="date" className="input" min={today} value={f.date} onChange={(e) => apply({ date: e.target.value })} />
          {f.bookingType === "hourly" && f.date && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input type="time" step={3600} className="input" value={f.startTime} onChange={(e) => apply({ startTime: e.target.value })} />
              <input type="time" step={3600} className="input" value={f.endTime} onChange={(e) => apply({ endTime: e.target.value })} />
            </div>
          )}
        </div>
        <div>
          <label className="label">Space type</label>
          <select className="input" value={f.type} onChange={(e) => apply({ type: e.target.value })}>
            <option value="">Any type</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Price per {unit} (₹)</label>
          <div className="grid grid-cols-2 gap-2">
            <input className="input" inputMode="numeric" placeholder="Min" value={f.minPrice} onChange={(e) => setF({ ...f, minPrice: e.target.value.replace(/\D/g, "") })} onBlur={() => apply({})} />
            <input className="input" inputMode="numeric" placeholder="Max" value={f.maxPrice} onChange={(e) => setF({ ...f, maxPrice: e.target.value.replace(/\D/g, "") })} onBlur={() => apply({})} />
          </div>
        </div>
        <div>
          <label className="label">Minimum Wi-Fi speed</label>
          <div className="flex flex-wrap gap-1.5">
            {["", "50", "100", "300"].map((v) => (
              <button key={v} onClick={() => apply({ minWifi: v })} className={`chip ${f.minWifi === v ? "chip-on" : "chip-off"}`}>
                {v ? `${v}+ Mbps` : "Any"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Amenities</label>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(AMENITY_LABELS).map(([k, v]) => {
              const on = f.amenities.includes(k);
              return (
                <button
                  key={k}
                  onClick={() => apply({ amenities: on ? f.amenities.filter((a) => a !== k) : [...f.amenities, k] })}
                  className={`chip ${on ? "chip-on" : "chip-off"}`}
                >
                  {v}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={f.secure} onChange={(e) => apply({ secure: e.target.checked })} />
            Secure &amp; private spaces only
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={f.verified} onChange={(e) => apply({ verified: e.target.checked })} />
            Verified hosts only
          </label>
        </div>
        <button className="btn-secondary w-full" onClick={() => router.replace("/search")}>
          Reset filters
        </button>
      </aside>

      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{f.city ? `Workspaces in ${f.city}` : "All workspaces"}</h1>
            <p className="text-sm text-slate-500">
              {spaces ? `${spaces.length} space${spaces.length === 1 ? "" : "s"}` : "Searching..."}
              {f.date ? ` available on ${f.date}` : ""}
            </p>
          </div>
          <select className="input w-auto" value={f.sort} onChange={(e) => apply({ sort: e.target.value })}>
            <option value="recommended">Recommended</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Top rated</option>
            <option value="wifi">Fastest Wi-Fi</option>
          </select>
        </div>
        <ErrorBox message={error} />
        {!spaces ? (
          <Spinner />
        ) : spaces.length === 0 ? (
          <div className="card p-10 text-center text-slate-500">No spaces match these filters. Try widening your search.</div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {spaces.map((s) => (
              <SpaceCard key={s.id} space={s} bookingType={f.bookingType} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
