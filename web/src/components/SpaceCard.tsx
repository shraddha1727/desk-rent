import Link from "next/link";
import { headlinePrice, inr, priceFor, TYPE_LABELS, UNIT_LABEL } from "@/lib/format";
import type { BookingType, Space } from "@/lib/types";
import { Photo, SecureBadge, VerifiedBadge, WifiBadge } from "./ui";

export function SpaceCard({ space, bookingType }: { space: Space; bookingType?: BookingType }) {
  const p = bookingType ? { amount: priceFor(space, bookingType), unit: UNIT_LABEL[bookingType] } : headlinePrice(space);
  return (
    <Link
      href={`/spaces/${space.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <Photo src={space.photos[0]} alt={space.title} className="h-full w-full transition duration-300 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm">
          {TYPE_LABELS[space.type] ?? space.type}
        </span>
        {space.seatsLeft != null && (
          <span className="absolute right-3 top-3 rounded-full bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
            {space.seatsLeft} free
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug text-slate-900">{space.title}</h3>
          {space.rating != null ? (
            <span className="flex shrink-0 items-center gap-1 text-sm font-medium">
              <span className="text-amber-500">★</span>
              {space.rating.toFixed(1)}
              <span className="text-slate-400">({space.reviewCount})</span>
            </span>
          ) : (
            <span className="shrink-0 text-xs text-slate-400">New</span>
          )}
        </div>
        <p className="text-sm text-slate-500">
          {space.area}, {space.city} · {space.capacity} {space.capacity === 1 ? "unit" : "desks"}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <WifiBadge mbps={space.wifiMbps} small />
          {space.secure && <SecureBadge small />}
          {space.host?.verified && <VerifiedBadge small />}
        </div>
        <div className="mt-auto pt-2 text-sm">
          {p?.amount != null ? (
            <>
              <span className="text-lg font-bold text-slate-900">{inr(p.amount)}</span>
              <span className="text-slate-500"> / {p.unit}</span>
            </>
          ) : (
            <span className="text-slate-400">Not available for this booking type</span>
          )}
        </div>
      </div>
    </Link>
  );
}
