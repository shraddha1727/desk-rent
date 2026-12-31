"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { AMENITY_LABELS, CITIES, TYPE_LABELS } from "@/lib/format";
import type { Space } from "@/lib/types";
import { ErrorBox } from "./ui";

type FormState = {
  title: string;
  description: string;
  type: string;
  city: string;
  area: string;
  address: string;
  photos: string;
  amenities: string[];
  wifiMbps: string;
  capacity: string;
  priceHourly: string;
  priceDaily: string;
  priceMonthly: string;
  openTime: string;
  closeTime: string;
  rules: string;
  secure: boolean;
  autoAccept: boolean;
  active: boolean;
};

function initial(s?: Space): FormState {
  return {
    title: s?.title ?? "",
    description: s?.description ?? "",
    type: s?.type ?? "hot_desk",
    city: s?.city ?? "Mumbai",
    area: s?.area ?? "",
    address: s?.address ?? "",
    photos: s?.photos.join("\n") ?? "",
    amenities: s?.amenities ?? ["wifi"],
    wifiMbps: String(s?.wifiMbps ?? 100),
    capacity: String(s?.capacity ?? 4),
    priceHourly: s?.priceHourly != null ? String(s.priceHourly) : "",
    priceDaily: s?.priceDaily != null ? String(s.priceDaily) : "",
    priceMonthly: s?.priceMonthly != null ? String(s.priceMonthly) : "",
    openTime: s?.openTime ?? "09:00",
    closeTime: s?.closeTime ?? "19:00",
    rules: s?.rules ?? "",
    secure: s?.secure ?? false,
    autoAccept: s?.autoAccept ?? true,
    active: s?.active ?? true,
  };
}

export function SpaceForm({ space }: { space?: Space }) {
  const router = useRouter();
  const [f, setF] = useState<FormState>(() => initial(space));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));
  const num = (v: string) => (v.trim() === "" ? null : Number(v));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      ...f,
      photos: f.photos.split(/[\n,]+/).map((p) => p.trim()).filter(Boolean),
      wifiMbps: Number(f.wifiMbps),
      capacity: Number(f.capacity),
      priceHourly: num(f.priceHourly),
      priceDaily: num(f.priceDaily),
      priceMonthly: num(f.priceMonthly),
    };
    try {
      if (space) await api(`/spaces/${space.id}`, { method: "PUT", body });
      else await api("/spaces", { body });
      router.push("/host");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6 px-6 py-8">
      <h1 className="text-2xl font-bold tracking-tight">{space ? "Edit space" : "List a new space"}</h1>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Basics</h2>
        <div>
          <label className="label">Title</label>
          <input className="input" required minLength={3} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Sunny hot desks near the station" />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input" rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} />
        </div>
        <div>
          <label className="label">Type</label>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <button type="button" key={k} onClick={() => set("type", k)} className={`chip ${f.type === k ? "chip-on" : "chip-off"}`}>
                {v}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Location</h2>
        <div>
          <label className="label">City</label>
          <select className="input" value={f.city} onChange={(e) => set("city", e.target.value)}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Area</label>
          <input className="input" required value={f.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Indiranagar" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Address</label>
          <input className="input" required value={f.address} onChange={(e) => set("address", e.target.value)} />
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Photos, amenities &amp; trust</h2>
        <div>
          <label className="label">Photo URLs (one per line)</label>
          <textarea className="input font-mono text-xs" rows={3} value={f.photos} onChange={(e) => set("photos", e.target.value)} placeholder="https://..." />
        </div>
        <div>
          <label className="label">Amenities</label>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(AMENITY_LABELS).map(([k, v]) => {
              const on = f.amenities.includes(k);
              return (
                <button type="button" key={k} onClick={() => set("amenities", on ? f.amenities.filter((a) => a !== k) : [...f.amenities, k])} className={`chip ${on ? "chip-on" : "chip-off"}`}>
                  {v}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Wi-Fi speed (Mbps)</label>
            <input className="input" type="number" min={0} required value={f.wifiMbps} onChange={(e) => set("wifiMbps", e.target.value)} />
          </div>
          <div>
            <label className="label">Capacity (desks)</label>
            <input className="input" type="number" min={1} required value={f.capacity} onChange={(e) => set("capacity", e.target.value)} />
          </div>
        </div>
        <label className="flex items-start gap-3 rounded-xl bg-indigo-50 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-teal-700" checked={f.secure} onChange={(e) => set("secure", e.target.checked)} />
          <span>
            <span className="font-semibold">Secure &amp; private space</span>
            <span className="block text-slate-600">Private / password-protected network, controlled entry, and lockable storage.</span>
          </span>
        </label>
      </section>

      <section className="card grid gap-4 p-6 sm:grid-cols-3">
        <h2 className="font-semibold sm:col-span-3">Pricing (₹) &amp; hours</h2>
        <div>
          <label className="label">Per hour</label>
          <input className="input" type="number" min={1} value={f.priceHourly} onChange={(e) => set("priceHourly", e.target.value)} placeholder="Not offered" />
        </div>
        <div>
          <label className="label">Per day</label>
          <input className="input" type="number" min={1} value={f.priceDaily} onChange={(e) => set("priceDaily", e.target.value)} placeholder="Not offered" />
        </div>
        <div>
          <label className="label">Per month</label>
          <input className="input" type="number" min={1} value={f.priceMonthly} onChange={(e) => set("priceMonthly", e.target.value)} placeholder="Not offered" />
        </div>
        <div>
          <label className="label">Opens</label>
          <input className="input" type="time" value={f.openTime} onChange={(e) => set("openTime", e.target.value)} />
        </div>
        <div>
          <label className="label">Closes</label>
          <input className="input" type="time" value={f.closeTime} onChange={(e) => set("closeTime", e.target.value)} />
        </div>
        <div className="sm:col-span-3">
          <label className="label">House rules</label>
          <textarea className="input" rows={2} value={f.rules} onChange={(e) => set("rules", e.target.value)} />
        </div>
      </section>

      <section className="card space-y-3 p-6 text-sm">
        <label className="flex items-center justify-between">
          <span>
            <span className="font-semibold">Auto-accept bookings</span>
            <span className="block text-slate-500">Off = you approve each request from your dashboard.</span>
          </span>
          <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={f.autoAccept} onChange={(e) => set("autoAccept", e.target.checked)} />
        </label>
        <label className="flex items-center justify-between">
          <span className="font-semibold">Listed (visible in search)</span>
          <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={f.active} onChange={(e) => set("active", e.target.checked)} />
        </label>
      </section>

      <ErrorBox message={error} />
      <div className="flex justify-end gap-3">
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Cancel
        </button>
        <button className="btn-primary px-6" disabled={busy}>
          {busy ? "Saving..." : space ? "Save changes" : "Publish space"}
        </button>
      </div>
    </form>
  );
}
