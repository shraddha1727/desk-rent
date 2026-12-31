"use client";

import { FALLBACK_PHOTO } from "@/lib/format";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#0f766e" />
        <rect x="7" y="15" width="18" height="3" rx="1.5" fill="#fff" />
        <rect x="9" y="18" width="2.5" height="7" rx="1" fill="#fff" />
        <rect x="20.5" y="18" width="2.5" height="7" rx="1" fill="#fff" />
        <rect x="12" y="8" width="8" height="6" rx="1.5" fill="#f59e0b" />
      </svg>
      <span className="text-lg">
        Nook<span className="text-teal-700">wise</span>
      </span>
    </span>
  );
}

export function VerifiedBadge({ small }: { small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-teal-50 font-medium text-teal-800 ring-1 ring-teal-200 ${
        small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
      title="Identity and premises verified by Nookwise (mock KYC)"
    >
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
        <path d="M10 1l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L10 19l-2.4-1.8-3 .2-.9-2.9L1.3 12.7l1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2L10 1zm-1.2 11.6l5-5-1.2-1.2-3.8 3.8-1.8-1.8-1.2 1.2 3 3z" />
      </svg>
      Verified host
    </span>
  );
}

export function SecureBadge({ small }: { small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-indigo-50 font-medium text-indigo-800 ring-1 ring-indigo-200 ${
        small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
      title="Private network, controlled access and lockable storage"
    >
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
        <path d="M10 2a4 4 0 00-4 4v2H5a1 1 0 00-1 1v8a1 1 0 001 1h10a1 1 0 001-1V9a1 1 0 00-1-1h-1V6a4 4 0 00-4-4zm-2 6V6a2 2 0 114 0v2H8z" />
      </svg>
      Secure &amp; private
    </span>
  );
}

export function WifiBadge({ mbps, small }: { mbps: number; small?: boolean }) {
  const tone = mbps >= 300 ? "text-emerald-700 bg-emerald-50 ring-emerald-200" : mbps >= 100 ? "text-sky-700 bg-sky-50 ring-sky-200" : "text-slate-700 bg-slate-50 ring-slate-200";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-medium ring-1 ${tone} ${small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"}`}>
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
        <path d="M10 15.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 11c1.7 0 3.2.7 4.3 1.8l-1.4 1.4A4.1 4.1 0 0010 13c-1.1 0-2.2.5-2.9 1.2l-1.4-1.4A6 6 0 0110 11zm0-4c2.8 0 5.3 1.1 7.1 3l-1.4 1.4A8 8 0 0010 9a8 8 0 00-5.7 2.4L2.9 10A10 10 0 0110 7zm0-4c3.9 0 7.4 1.6 9.9 4.1l-1.4 1.4A12 12 0 0010 5a12 12 0 00-8.5 3.5L.1 7.1A14 14 0 0110 3z" />
      </svg>
      {mbps} Mbps
    </span>
  );
}

export function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "lg" }) {
  const cls = size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5";
  return (
    <span className="inline-flex items-center" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className={`${cls} ${i <= Math.round(value) ? "text-amber-400" : "text-slate-200"}`} fill="currentColor" aria-hidden>
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
        </svg>
      ))}
    </span>
  );
}

export function Photo({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src || FALLBACK_PHOTO}
      alt={alt}
      className={`object-cover ${className}`}
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).src = FALLBACK_PHOTO;
      }}
    />
  );
}

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  confirmed: "bg-teal-50 text-teal-800 ring-teal-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  declined: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ${STATUS_STYLE[status] ?? STATUS_STYLE.completed}`}>
      {status}
    </span>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</div>;
}

export function Spinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
      {label}
    </div>
  );
}

/**
 * MOCK QR: a deterministic 21x21 pattern derived from the check-in code.
 * It is visual only; hosts type or scan the code string itself.
 */
export function PseudoQR({ value, size = 120 }: { value: string; size?: number }) {
  const n = 21;
  let h = 2166136261;
  const cells: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h ^= value.charCodeAt(i % value.length) + i;
    h = Math.imul(h, 16777619) >>> 0;
    cells.push((h & 7) < 4);
  }
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) {
        return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) ? 1 : 0;
      }
    }
    return -1;
  };
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className="rounded bg-white" shapeRendering="crispEdges">
      {cells.map((on, i) => {
        const x = i % n, y = Math.floor(i / n);
        const f = finder(x, y);
        const fill = f === -1 ? on : f === 1;
        return fill ? <rect key={i} x={x} y={y} width={1} height={1} fill="#0f172a" /> : null;
      })}
    </svg>
  );
}
