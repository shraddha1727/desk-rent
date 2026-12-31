"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { RequireRole } from "@/components/RequireRole";
import { ErrorBox, Photo, Spinner, StatusPill, VerifiedBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtRange, inr, TYPE_LABELS } from "@/lib/format";
import type { Earnings, HostBooking, Space } from "@/lib/types";

export default function HostPage() {
  return (
    <RequireRole role="host">
      <HostDashboard />
    </RequireRole>
  );
}

function HostDashboard() {
  const { user, refresh } = useAuth();
  const [earnings, setEarnings] = useState<Earnings | null>(null);
  const [spaces, setSpaces] = useState<Space[] | null>(null);
  const [bookings, setBookings] = useState<HostBooking[] | null>(null);
  const [filter, setFilter] = useState("pending");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([
      api<Earnings>("/host/earnings"),
      api<{ spaces: Space[] }>("/host/spaces"),
      api<{ bookings: HostBooking[] }>("/host/bookings"),
    ])
      .then(([e, s, b]) => {
        setEarnings(e);
        setSpaces(s.spaces);
        setBookings(b.bookings);
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (!earnings || !spaces || !bookings) return error ? <div className="mx-auto max-w-3xl p-10"><ErrorBox message={error} /></div> : <Spinner />;

  const shown = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {user?.name.split(" ")[0]}</h1>
          <p className="text-slate-500">Manage your spaces, requests and earnings.</p>
        </div>
        <div className="flex items-center gap-3">
          {user?.verified ? (
            <VerifiedBadge />
          ) : (
            <button className="btn-secondary" onClick={() => act(async () => { await api("/host/verify", { method: "POST" }); await refresh(); })}>
              Verify my identity (mock KYC)
            </button>
          )}
          <Link href="/host/spaces/new" className="btn-primary">
            + List a space
          </Link>
        </div>
      </div>
      <ErrorBox message={error} />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Gross bookings" value={inr(earnings.gross)} sub={`${earnings.bookingCount} confirmed / completed`} />
        <Stat label={`Platform fee (${earnings.platformFeePct}%)`} value={`− ${inr(earnings.platformFee)}`} sub="Nookwise service fee" />
        <Stat label="Net earnings" value={inr(earnings.net)} sub={`${inr(earnings.paidOut)} paid out · ${inr(earnings.upcoming)} upcoming`} highlight />
        <Stat label="Pending requests" value={String(earnings.pendingRequests)} sub="Awaiting your decision" />
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Bookings for my spaces</h2>
            <div className="flex flex-wrap gap-1.5">
              {["pending", "confirmed", "completed", "cancelled", "declined", "all"].map((s) => (
                <button key={s} onClick={() => setFilter(s)} className={`chip capitalize ${filter === s ? "chip-on" : "chip-off"}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          {shown.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">No {filter === "all" ? "" : filter} bookings.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {shown.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusPill status={b.status} />
                      <span className="font-medium">{b.worker.name}</span>
                      <span className="text-xs text-slate-400">{b.worker.email}</span>
                    </div>
                    <p className="mt-1 text-sm">{b.space.title}</p>
                    <p className="text-sm text-slate-500">
                      {fmtRange(b)} · {b.seats} seat{b.seats > 1 ? "s" : ""} · {inr(b.amount)}
                    </p>
                    <p className="font-mono text-xs text-slate-400">
                      {b.checkInCode}
                      {b.checkedInAt && " · checked in"}
                    </p>
                  </div>
                  {b.status === "pending" && (
                    <div className="flex gap-2">
                      <button className="btn-secondary px-3 py-1.5" onClick={() => act(() => api(`/host/bookings/${b.id}`, { method: "PATCH", body: { action: "decline" } }))}>
                        Decline
                      </button>
                      <button className="btn-primary px-3 py-1.5" onClick={() => act(() => api(`/host/bookings/${b.id}`, { method: "PATCH", body: { action: "accept" } }))}>
                        Accept
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-8">
          <CheckIn onDone={load} />
          <section className="card p-5">
            <h2 className="text-lg font-semibold">Earnings by space</h2>
            {earnings.bySpace.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No earnings yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {earnings.bySpace.map((s) => {
                  const pct = earnings.gross ? (s.gross / earnings.gross) * 100 : 0;
                  return (
                    <li key={s.spaceId}>
                      <div className="flex justify-between text-sm">
                        <span className="truncate pr-2">{s.title}</span>
                        <span className="font-medium">{inr(s.gross)}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-teal-600" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold">My spaces ({spaces.length})</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map((s) => (
            <div key={s.id} className="card overflow-hidden">
              <Photo src={s.photos[0]} alt={s.title} className="aspect-[16/9] w-full" />
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{s.title}</p>
                    <p className="text-sm text-slate-500">
                      {TYPE_LABELS[s.type]} · {s.area}, {s.city}
                    </p>
                  </div>
                  {!s.active && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500">Hidden</span>}
                </div>
                <p className="text-sm text-slate-500">
                  {s.capacity} desks · {s.wifiMbps} Mbps · {s.bookingCount ?? 0} bookings
                  {s.rating != null && ` · ★ ${s.rating.toFixed(1)}`}
                </p>
                <label className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span>Auto-accept bookings</span>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-teal-700"
                    checked={s.autoAccept}
                    onChange={(e) => act(() => api(`/host/spaces/${s.id}/auto-accept`, { method: "PATCH", body: { autoAccept: e.target.checked } }))}
                  />
                </label>
                <div className="flex gap-2 pt-1">
                  <Link href={`/host/spaces/${s.id}/edit`} className="btn-secondary flex-1 py-2">
                    Edit
                  </Link>
                  <Link href={`/spaces/${s.id}`} className="btn-secondary flex-1 py-2">
                    View
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl p-5 shadow-sm ${highlight ? "bg-teal-700 text-white" : "card"}`}>
      <p className={`text-xs font-semibold uppercase tracking-wide ${highlight ? "text-teal-100" : "text-slate-500"}`}>{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      <p className={`mt-1 text-xs ${highlight ? "text-teal-100" : "text-slate-500"}`}>{sub}</p>
    </div>
  );
}

function CheckIn({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const r = await api<{ worker: string; space: string }>("/host/checkin", { body: { code } });
      setMsg({ ok: true, text: `${r.worker} checked in at ${r.space}.` });
      setCode("");
      onDone();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
  };
  return (
    <section className="card p-5">
      <h2 className="text-lg font-semibold">Check in a guest</h2>
      <p className="text-sm text-slate-500">Enter or scan the code from the worker&apos;s booking.</p>
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <input className="input font-mono uppercase" placeholder="NW-XXXXXX" value={code} onChange={(e) => setCode(e.target.value)} required />
        <button className="btn-primary">Check in</button>
      </form>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-teal-700" : "text-rose-600"}`}>{msg.text}</p>}
    </section>
  );
}
