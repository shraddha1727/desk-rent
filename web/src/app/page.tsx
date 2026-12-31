"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SpaceCard } from "@/components/SpaceCard";
import { api } from "@/lib/api";
import { CITIES, istDate } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import type { BookingType, Space } from "@/lib/types";

const TRUST = [
  { title: "Verified hosts", body: "Hosts complete identity and premises checks before earning the verified badge." },
  { title: "Real Wi-Fi speeds", body: "Every listing shows its measured Mbps so you can filter for video-call-ready spaces." },
  { title: "Secure & private flag", body: "Spaces with private networks, controlled entry and lockable storage are clearly marked." },
  { title: "Reviews from real bookings", body: "Only workers who completed a booking can leave a review. No fake ratings." },
];

export default function Home() {
  const router = useRouter();
  const [city, setCity] = useState("Mumbai");
  const [bookingType, setBookingType] = useState<BookingType>("daily");
  const [date, setDate] = useState("");
  const today = useToday();
  const [featured, setFeatured] = useState<Space[]>([]);

  useEffect(() => {
    setDate(istDate(1));
    api<{ spaces: Space[] }>("/spaces?sort=rating")
      .then((r) => setFeatured(r.spaces.slice(0, 6)))
      .catch(() => setFeatured([]));
  }, []);

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({ city, bookingType, ...(date ? { date } : {}) });
    router.push(`/search?${qs}`);
  };

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-900 via-teal-800 to-teal-700 text-white">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-6 py-20 sm:py-24">
          <p className="mb-3 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-100">
            Mumbai · Bangalore · Pune · Delhi
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Stop working from bed. <span className="text-amber-300">Book a desk</span> around the corner.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-teal-50/90">
            Hot desks, private cabins, cafe corners and quiet home offices, by the hour, day or month. Hosted by verified
            offices and neighbours with space to spare.
          </p>

          <form onSubmit={go} className="mt-10 grid max-w-4xl gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-xl sm:grid-cols-[1fr_1fr_1fr_auto]">
            <div className="px-2">
              <label className="label">City</label>
              <select className="input border-0 px-0 shadow-none focus:ring-0" value={city} onChange={(e) => setCity(e.target.value)}>
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="px-2 sm:border-l sm:border-slate-200">
              <label className="label">Book by</label>
              <select className="input border-0 px-0 shadow-none focus:ring-0" value={bookingType} onChange={(e) => setBookingType(e.target.value as BookingType)}>
                <option value="hourly">Hour</option>
                <option value="daily">Day</option>
                <option value="monthly">Month</option>
              </select>
            </div>
            <div className="px-2 sm:border-l sm:border-slate-200">
              <label className="label">{bookingType === "hourly" ? "Date" : "Start date"}</label>
              <input type="date" className="input border-0 px-0 shadow-none focus:ring-0" value={date} min={today} onChange={(e) => setDate(e.target.value)} />
            </div>
            <button className="btn-primary h-full px-8 text-base">Search</button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t) => (
            <div key={t.title} className="card p-5">
              <div className="mb-3 h-1.5 w-10 rounded-full bg-amber-400" />
              <h3 className="font-semibold">{t.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{t.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Top-rated spaces</h2>
            <p className="text-slate-500">Loved by remote workers and freelancers this month.</p>
          </div>
          <Link href="/search" className="text-sm font-semibold text-teal-700 hover:underline">
            Browse all
          </Link>
        </div>
        {featured.length === 0 ? (
          <p className="card p-8 text-center text-slate-500">Start the backend on :4004 to see spaces.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s) => (
              <SpaceCard key={s.id} space={s} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-12 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Have a spare desk, cabin or home office?</h2>
            <p className="mt-1 text-slate-600">List it in minutes, set your own hours and prices, and approve every booking or auto-accept.</p>
          </div>
          <Link href="/signup?role=host" className="btn-primary px-6">
            Become a host
          </Link>
        </div>
      </section>
    </div>
  );
}
