# Nookwise: rent a desk near you

Flexible desk and workspace rental. **Hosts** (offices with spare desks, cafes, people with a home office) list hot desks, dedicated desks, private cabins, meeting rooms and home offices by the hour, day or month. **Workers** (remote workers, freelancers) search by city/area, date, price, amenities and Wi-Fi speed, then book with availability checks so a space is never overbooked.

Trust features (from viewer concerns about network, security and privacy):
- **Verified host** badge (mock KYC: `POST /api/host/verify`)
- **Wi-Fi speed in Mbps** on every listing, filterable (`minWifi`)
- **Secure & private** flag (private network, controlled entry, lockable storage), filterable
- **Reviews only from completed bookings**, with an average rating per space

| Part | Folder | Stack | Port |
|------|--------|-------|------|
| API | `backend/` | Express + TypeScript + Prisma + Postgres (Neon) + zod + JWT + bcryptjs (tsx) | 4004 |
| Web | `web/` | Next.js (App Router) + TypeScript + Tailwind | 3004 |
| Mobile | `app/` | Expo + expo-router + TypeScript | Expo dev server |

**Deployed** on Vercel: web at https://nookwise-web.vercel.app, API at https://nookwise-api.vercel.app/api (Express on Vercel, Postgres on Neon; use a separate `?schema=` for local dev). Redeploy with `vercel deploy --prod --yes` inside `backend/` or `web/`.

## Run it

### 1. Backend (port 4004)

```bash
cd backend
npm install
cp .env.example .env        # PORT=4004, DATABASE_URL (Neon pooled URL with ?schema=...), DIRECT_URL, JWT_SECRET
npx prisma db push          # creates the tables in that Postgres schema and generates the client
npm run seed                # demo users, 15 spaces, bookings, reviews (re-runnable; it WIPES data: never run against production)
npm run dev                 # http://localhost:4004/api/health
```

Demo logins (password `password123`):
- `worker@demo.com`: worker with upcoming, pending and completed bookings (two completed bookings are still unreviewed, so you can try reviewing)
- `host@demo.com`: verified host (Priya) with 5 spaces, pending requests and earnings
- Extra: `rahul.host@demo.com` (verified host), `anita.host@demo.com` (unverified host), `kavya@demo.com` (worker)

### 2. Web (port 3004)

```bash
cd web
npm install
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:4004/api
npm run dev                 # http://localhost:3004
```

Pages: `/` (hero search and top-rated), `/search` (filters), `/spaces/[id]` (detail, availability, booking and mock checkout, reviews), `/login`, `/signup`, `/bookings` (worker: check-in code and QR, cancel, review), `/host` (earnings, accept/decline, auto-accept, check-in, verify), `/host/spaces/new`, `/host/spaces/[id]/edit`.

### 3. Mobile app (Expo)

```bash
cd app
npm install
cp .env.example .env        # EXPO_PUBLIC_API_URL=http://localhost:4004/api
npx expo start              # press w for web, or scan with Expo Go
```

On a physical phone, set `EXPO_PUBLIC_API_URL` to your computer's LAN IP (e.g. `http://192.168.1.20:4004/api`). On the Android emulator, use `http://10.0.2.2:4004/api`. The token is stored in expo-secure-store on native and localStorage on web.

## API (all under `/api`, JSON, `Authorization: Bearer <jwt>`)

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/health` | public | |
| POST | `/auth/signup` | public | `{name,email,password,role:"worker"\|"host"}` |
| POST | `/auth/login` | public | returns `{token,user}` |
| GET | `/auth/me` | any | |
| GET | `/spaces/meta` | public | cities, types, amenities |
| GET | `/spaces` | public | filters: `q, city, area, type, bookingType, minPrice, maxPrice, amenities=wifi,ac, minWifi, secure, verified, date, startTime, endTime, seats, sort` |
| GET | `/spaces/:id` | public | includes host, reviews, avg rating |
| GET | `/spaces/:id/availability?date=` | public | hourly slots with free desks, and whole-day free count |
| POST | `/spaces` | host | create |
| PUT | `/spaces/:id` | host (owner) | partial update |
| POST | `/bookings/quote` | public | price and availability, no side effects |
| POST | `/bookings` | worker | books with mock payment; 409 if over capacity |
| GET | `/bookings/me` | worker | |
| GET | `/bookings/:id` | worker or host of space | |
| POST | `/bookings/:id/cancel` | worker | before start and before check-in; mock refund |
| POST | `/bookings/:id/review` | worker | only when the booking is `completed`; one per booking |
| GET | `/host/spaces` | host | |
| GET | `/host/bookings?status=` | host | |
| PATCH | `/host/bookings/:id` | host | `{action:"accept"\|"decline"}` |
| PATCH | `/host/spaces/:id/auto-accept` | host | `{autoAccept}` |
| POST | `/host/checkin` | host | `{code}`: marks the guest checked in (only from 1 hour before the start until the end, IST) |
| GET | `/host/earnings` | host | gross, 10% platform fee, net, paid out and upcoming, by space and month |
| POST | `/host/verify` | host | mock KYC: sets verified badge |

### Booking rules
- **Hourly**: same-day `startTime` to `endTime`, within the space's opening hours; billed per started hour.
- **Daily**: `date` + `days` (full calendar days). **Monthly**: `date` + `months` (30-day blocks).
- All times are IST. Bookings are `[start, end)`, so back-to-back slots don't conflict.
- **Capacity**: inside a DB transaction, the server computes the *peak* concurrent seats of overlapping `pending` and `confirmed` bookings (a sweep over boundaries). The booking is rejected with 409 if `peak + seats > capacity`. Pending requests hold seats until declined.
- Status flow: `pending` (host has auto-accept off) → `confirmed` or `declined`; `confirmed` → `completed` once the end time passes (set lazily on read); `cancelled` by the worker.

## Mocks and shortcuts
- **Payments** are mocked (`// MOCK` in `backend/src/routes/bookings.ts`): every booking is charged instantly with a fake `MOCKPAY-...` reference. Declines and cancellations are marked `refunded`. Pass `payment.simulate:"fail"` to test a declined payment.
- **Host verification** is a one-click mock (`POST /host/verify`), with no real KYC.
- **QR code** is a deterministic visual pattern made from the check-in code string. It is not a scannable QR; hosts type the code (e.g. `NW-AB12CD`) at `/host` check-in.
- Photos are URLs (seeded from Unsplash). There is no upload.
- Platform fee is a flat 10%. Payouts are simulated: completed bookings count as paid out.
- No maps or geo search: location search is by city and area text.
- Concurrency: booking creation locks the space row (a no-op `UPDATE` on it) inside the transaction, so concurrent bookings for one space are serialized on Postgres and cannot overbook.
