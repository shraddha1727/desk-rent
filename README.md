# Nookwise: rent a desk near you

Flexible hourly, daily and monthly workspace rental with overbooking-safe availability checks, host approval flows and verified-booking reviews.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-58-000020?logo=expo&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

**Live demo:** [nookwise-web.vercel.app](https://nookwise-web.vercel.app) (API: [nookwise-api.vercel.app/api/health](https://nookwise-api.vercel.app/api/health))

## Overview

Remote workers and freelancers need a reliable desk for a few hours or a month, while offices, cafes and home-office owners have desks sitting empty. Nookwise connects the two. Hosts list hot desks, dedicated desks, private cabins, meeting rooms and home offices with capacity, opening hours, amenities and measured Wi-Fi speed. Workers search by city, area, date, price and amenities, get a live quote, and book with a server-side capacity check so a space is never overbooked.

Trust is built into the product rather than bolted on: hosts carry a verified badge, listings expose Wi-Fi speed in Mbps and a secure-and-private flag (controlled entry, private network, lockable storage), and only workers who completed a booking can leave a review.

## Features

**Workers**
- Search and filter spaces by text, city, area, type, booking type, price range, amenities, minimum Wi-Fi speed, secure flag, verified host, seats, date and time window
- Space detail with host profile, hourly availability grid (free desks per slot), average rating and reviews
- Instant quote (`POST /bookings/quote`) before committing; hourly, daily (full days) and monthly (30-day blocks) bookings
- Booking with mock checkout, a check-in code (`NW-XXXXXX`) and a visual QR pattern
- Cancel before start (mock refund); review a space once per completed booking

**Hosts**
- Create and edit listings (type, capacity, prices per unit, opening hours, amenities, Wi-Fi Mbps, secure flag, photos as URLs)
- Toggle auto-accept per space; accept or decline pending requests
- Check guests in by typing their code (allowed from 1 hour before start until the end of the booking)
- Earnings dashboard: gross, 10% platform fee, net, paid out vs upcoming, broken down by space and by month
- One-click verified-host badge (mock KYC)

## Tech stack

| Layer | Technology | Why |
|---|---|---|
| API | Express 5 + TypeScript, run with `tsx` | Small surface, easy to deploy as a single serverless function on Vercel |
| ORM / DB | Prisma 6 + PostgreSQL (Neon) | Typed queries, interactive transactions for the booking lock, pooled and direct URLs for serverless |
| Validation | zod | One schema per route body and query; errors map to 400 |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` | Stateless role-based auth (`worker` / `host`) shared by web and mobile |
| Web | Next.js 16 (App Router) + Tailwind CSS 4 | File-based routing, fast iteration on a form-heavy UI |
| Mobile | Expo SDK 58 + expo-router + expo-secure-store | Same API client as web, native token storage, runs on iOS, Android and web |

## Architecture

Two clients talk to one REST API over JSON with a `Bearer` token. All business rules (pricing, availability, status transitions) live in the API; clients only render.

```
 +------------------+      +------------------+
 |  Web (Next.js)   |      |  Mobile (Expo)   |
 |  :3004           |      |  expo-router     |
 +--------+---------+      +---------+--------+
          |   HTTPS / JSON, Authorization: Bearer <jwt>
          +-----------+-----------+
                      v
           +----------------------+
           |  API (Express 5)     |
           |  :4004  /api/*       |
           |  zod . JWT . Prisma  |
           +----------+-----------+
                      v
           +----------------------+
           |  PostgreSQL (Neon)   |
           +----------------------+
```

```
desk-rent/
  backend/
    prisma/        schema.prisma (User, Space, Booking, Review), seed.ts
    src/lib/       auth.ts, booking.ts, constants.ts, http.ts, prisma.ts, serialize.ts
    src/routes/    auth.ts, spaces.ts, bookings.ts, host.ts
  web/
    src/app/       /, /search, /spaces/[id], /login, /signup, /bookings, /host, /host/spaces/new, /host/spaces/[id]/edit
  app/
    src/app/       (auth)/login, (auth)/signup, (tabs)/..., space/[id], host/space-form
    src/components/, src/lib/
```

## Key engineering decisions

- **Peak-occupancy availability, not naive overlap counting** (`backend/src/lib/booking.ts`, `peakOccupancy`). Overlapping `pending` and `confirmed` bookings are turned into start/end boundary events and swept in time order to find the true peak number of seats in use. Two non-overlapping bookings inside the requested window therefore do not double count, and ends sort before starts so back-to-back `[start, end)` bookings never conflict.
- **Overbooking protection under concurrency** (`backend/src/routes/bookings.ts`). Booking creation runs inside a Prisma interactive transaction that first issues a no-op `UPDATE` on the space row. That takes the row lock in Postgres, so concurrent bookings for the same space are serialized and the capacity check (`peak + seats > capacity` returns 409) cannot race. A Prisma update is used instead of raw SQL so the query stays schema-qualified behind the Neon pooler.
- **Pending requests hold seats.** `ACTIVE_STATUSES = ["pending", "confirmed"]` means a host with auto-accept off cannot have the same desk requested twice; seats are released only on decline or cancel.
- **Deterministic IST time handling.** All dates are parsed with an explicit `+05:30` offset (`toDate`), impossible dates such as `2027-02-30` are rejected instead of rolling over, hourly bookings must sit inside the space's opening hours and are billed per started hour, and earnings are grouped by IST month.
- **Lazy status completion.** Instead of a cron job, `completePastBookings()` marks `confirmed` bookings whose end has passed as `completed` on read, which keeps serverless deployment simple while still gating reviews on completion.
- **Role-scoped JWT middleware** (`backend/src/lib/auth.ts`). Tokens carry `{id, role, email}` with a 7-day expiry; `requireAuth` and `requireRole("host" | "worker")` guard each route group, and ownership checks (host of the space, worker on the booking) are enforced in handlers.

## Getting started

Prerequisites: Node.js 20+, npm, a PostgreSQL database (a free Neon project works; use a dedicated `schema=` for local development).

### Backend (port 4004)

```bash
cd backend
npm install
cp .env.example .env     # PORT=4004, DATABASE_URL (pooled, ?schema=...), DIRECT_URL, JWT_SECRET
npx prisma db push       # create tables in that schema and generate the client
npm run seed             # demo users, 15 spaces, bookings, reviews (wipes the schema; never run on production)
npm run dev              # http://localhost:4004/api/health
```

Demo accounts (password `password123`):

| Email | Role | Notes |
|---|---|---|
| `worker@demo.com` | worker | upcoming, pending and completed bookings; two completed bookings are unreviewed |
| `host@demo.com` | host | verified host with 5 spaces, pending requests and earnings |
| `rahul.host@demo.com` | host | verified |
| `anita.host@demo.com` | host | unverified |
| `kavya@demo.com` | worker | |

### Web (port 3004)

```bash
cd web
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4004/api
npm run dev                  # http://localhost:3004
```

### Mobile (Expo)

```bash
cd app
npm install
cp .env.example .env         # EXPO_PUBLIC_API_URL=http://localhost:4004/api
npx expo start               # press w for web, or scan with Expo Go
```

On a physical phone set `EXPO_PUBLIC_API_URL` to your computer's LAN IP (for example `http://192.168.1.20:4004/api`); on the Android emulator use `http://10.0.2.2:4004/api`. The token is stored in `expo-secure-store` on native and `localStorage` on web.

## API reference

All routes are under `/api`, speak JSON, and take `Authorization: Bearer <jwt>` where auth is required.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | public | Health check |
| POST | `/auth/signup` | public | `{name, email, password, role: "worker" \| "host"}` |
| POST | `/auth/login` | public | Returns `{token, user}` |
| GET | `/auth/me` | any | Current user |
| GET | `/spaces/meta` | public | Cities, space types, amenities |
| GET | `/spaces` | public | Filters: `q, city, area, type, bookingType, minPrice, maxPrice, amenities=wifi,ac, minWifi, secure, verified, date, startTime, endTime, seats, sort` |
| GET | `/spaces/:id` | public | Detail with host, reviews and average rating |
| GET | `/spaces/:id/availability?date=` | public | Hourly slots with free desks, plus whole-day free count |
| POST | `/spaces` | host | Create a space |
| PUT | `/spaces/:id` | host (owner) | Partial update |
| POST | `/bookings/quote` | public | Price and availability, no side effects |
| POST | `/bookings` | worker | Book with mock payment; 409 if over capacity |
| GET | `/bookings/me` | worker | My bookings |
| GET | `/bookings/:id` | worker or host of the space | Booking detail |
| POST | `/bookings/:id/cancel` | worker | Before start and before check-in; mock refund |
| POST | `/bookings/:id/review` | worker | Only when `completed`; one per booking |
| GET | `/host/spaces` | host | My spaces |
| GET | `/host/bookings?status=` | host | Bookings on my spaces |
| PATCH | `/host/bookings/:id` | host | `{action: "accept" \| "decline"}` |
| PATCH | `/host/spaces/:id/auto-accept` | host | `{autoAccept}` |
| POST | `/host/checkin` | host | `{code}`: marks the guest checked in (1 hour before start until end, IST) |
| GET | `/host/earnings` | host | Gross, 10% platform fee, net, paid out and upcoming, by space and month |
| POST | `/host/verify` | host | Mock KYC: sets the verified badge |

Booking status flow: `pending` (auto-accept off) -> `confirmed` or `declined`; `confirmed` -> `completed` once the end time passes; `cancelled` by the worker.

## Screenshots

Screenshots coming soon.

<!-- add images under docs/screenshots and reference them here -->

## Limitations and roadmap

What is mocked or simplified today:

- **Payments** are mocked in `backend/src/routes/bookings.ts`: every booking is charged instantly with a `MOCKPAY-...` reference, declines and cancellations are marked `refunded`, and `payment.simulate: "fail"` exercises the declined path.
- **Host verification** is one click (`POST /host/verify`) with no real KYC.
- **QR code** is a deterministic visual pattern derived from the check-in code, not a scannable QR; hosts type the code at `/host`.
- **Photos** are URLs (seeded from Unsplash); there is no upload.
- **Payouts** are simulated: the platform fee is a flat 10% and completed bookings count as paid out.
- **Location** is city and area text; there are no maps or geo search.

Next steps:

1. Integrate a real payment gateway (Razorpay or Stripe) with webhooks driving `paymentStatus`.
2. Replace the visual pattern with a scannable QR and a host-side camera check-in.
3. Add geocoding and a map view to search, with distance-based sorting.
4. Image upload to object storage for listing photos.

## Author

Built by [Shraddha](https://github.com/shraddha1727).
