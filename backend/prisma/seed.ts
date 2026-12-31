import "dotenv/config";
import { PrismaClient, type Space } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;
const P = {
  office1: img("photo-1497366216548-37526070297c"),
  office2: img("photo-1497366811353-6870744d04b2"),
  office3: img("photo-1524758631624-e2822e304c36"),
  office4: img("photo-1527192491265-7e15c55b1ed2"),
  meeting: img("photo-1556761175-b413da4baf72"),
  team: img("photo-1519389950473-47ba0277781c"),
  desk: img("photo-1504384308090-c894fdcc538d"),
  open: img("photo-1497215728101-856f4ea42174"),
  people: img("photo-1521737604893-d14cc237f11d"),
  home: img("photo-1593062096033-9a26b09da705"),
  cafe1: img("photo-1554118811-1e0d58224f24"),
  cafe2: img("photo-1501339847302-ac426a4a7cbb"),
};

type SpaceSeed = {
  host: "priya" | "rahul" | "anita";
  title: string;
  description: string;
  type: string;
  city: string;
  area: string;
  address: string;
  photos: string[];
  amenities: string[];
  wifiMbps: number;
  capacity: number;
  priceHourly?: number;
  priceDaily?: number;
  priceMonthly?: number;
  openTime?: string;
  closeTime?: string;
  rules?: string;
  secure?: boolean;
  autoAccept?: boolean;
};

const spaces: SpaceSeed[] = [
  // Mumbai
  { host: "priya", title: "Harbourview Hot Desks", description: "Bright open-plan floor with sea-facing windows, ergonomic chairs and a quiet zone.", type: "hot_desk", city: "Mumbai", area: "Lower Parel", address: "4th Floor, Mill Compound, Senapati Bapat Marg, Lower Parel", photos: [P.office1, P.open], amenities: ["wifi", "ac", "power_backup", "coffee", "printer"], wifiMbps: 300, capacity: 20, priceHourly: 120, priceDaily: 599, priceMonthly: 8999, openTime: "08:00", closeTime: "22:00", rules: "Keep calls in phone booths. No outside food at desks.", secure: true },
  { host: "priya", title: "Bandra Private Cabin for 4", description: "Lockable glass cabin with whiteboard and a 43\" display. Great for small teams.", type: "private_cabin", city: "Mumbai", area: "Bandra West", address: "2nd Floor, Linking Road, Bandra West", photos: [P.office3, P.meeting], amenities: ["wifi", "ac", "power_backup", "coffee", "parking", "printer"], wifiMbps: 500, capacity: 4, priceHourly: 650, priceDaily: 3499, priceMonthly: 59999, openTime: "09:00", closeTime: "21:00", rules: "Cabin booked as a whole unit per seat.", secure: true, autoAccept: false },
  { host: "anita", title: "Brew & Build Cafe Desks", description: "Cosy cafe corner reserved for laptop workers. Bottomless filter coffee on daily passes.", type: "hot_desk", city: "Mumbai", area: "Andheri West", address: "Shop 7, Veera Desai Road, Andheri West", photos: [P.cafe1, P.cafe2], amenities: ["wifi", "ac", "coffee"], wifiMbps: 80, capacity: 8, priceHourly: 80, priceDaily: 399, openTime: "10:00", closeTime: "20:00", rules: "Order at least one item every 3 hours." },
  { host: "rahul", title: "Powai Lakeside Meeting Room", description: "8-seater meeting room with video conferencing kit, overlooking Powai lake.", type: "meeting_room", city: "Mumbai", area: "Powai", address: "Hiranandani Gardens, Powai", photos: [P.meeting, P.team], amenities: ["wifi", "ac", "power_backup", "coffee", "parking"], wifiMbps: 250, capacity: 1, priceHourly: 900, priceDaily: 5999, openTime: "08:00", closeTime: "20:00", rules: "Room is booked as a whole (capacity 1 booking).", secure: true },
  // Bangalore
  { host: "rahul", title: "Koramangala Founders Floor", description: "Startup-friendly coworking with dedicated desks, lockers and community events.", type: "dedicated_desk", city: "Bangalore", area: "Koramangala", address: "80 Feet Road, 4th Block, Koramangala", photos: [P.people, P.office2], amenities: ["wifi", "ac", "power_backup", "coffee", "printer"], wifiMbps: 1000, capacity: 30, priceDaily: 549, priceMonthly: 7499, openTime: "07:00", closeTime: "23:00", rules: "Dedicated desks include a personal locker.", secure: true },
  { host: "rahul", title: "Indiranagar Quiet Hot Desk", description: "Library-quiet floor for deep work. No calls on the main floor.", type: "hot_desk", city: "Bangalore", area: "Indiranagar", address: "12th Main, HAL 2nd Stage, Indiranagar", photos: [P.desk, P.open], amenities: ["wifi", "ac", "power_backup", "coffee"], wifiMbps: 400, capacity: 15, priceHourly: 100, priceDaily: 499, priceMonthly: 6999, openTime: "08:00", closeTime: "21:00", rules: "Silent floor. Use booths for calls." },
  { host: "anita", title: "HSR Home Studio Desk", description: "A spare room in a calm home office, with a standing desk and a second monitor.", type: "home_office", city: "Bangalore", area: "HSR Layout", address: "Sector 2, HSR Layout (exact address shared after booking)", photos: [P.home], amenities: ["wifi", "power_backup", "coffee"], wifiMbps: 150, capacity: 2, priceHourly: 70, priceDaily: 349, priceMonthly: 5499, openTime: "09:00", closeTime: "19:00", rules: "Pets at home (friendly cat). No smoking.", autoAccept: false },
  { host: "priya", title: "Whitefield Tech Park Cabin", description: "Private 2-person cabin inside an IT park with badge-controlled access.", type: "private_cabin", city: "Bangalore", area: "Whitefield", address: "ITPL Main Road, Whitefield", photos: [P.office4, P.office3], amenities: ["wifi", "ac", "power_backup", "coffee", "parking", "printer"], wifiMbps: 600, capacity: 2, priceDaily: 1999, priceMonthly: 34999, openTime: "08:00", closeTime: "20:00", rules: "Government ID required at reception.", secure: true },
  // Pune
  { host: "anita", title: "Koregaon Park Garden Cafe", description: "Leafy courtyard cafe with shaded work tables and plenty of plug points.", type: "hot_desk", city: "Pune", area: "Koregaon Park", address: "Lane 6, North Main Road, Koregaon Park", photos: [P.cafe2, P.cafe1], amenities: ["wifi", "coffee", "parking"], wifiMbps: 60, capacity: 10, priceHourly: 60, priceDaily: 299, openTime: "09:00", closeTime: "21:00", rules: "Minimum order on daily passes." },
  { host: "rahul", title: "Baner Business Hub", description: "Professional coworking with meeting rooms, reception and mail handling.", type: "dedicated_desk", city: "Pune", area: "Baner", address: "Baner-Pashan Link Road, Baner", photos: [P.office2, P.people], amenities: ["wifi", "ac", "power_backup", "coffee", "parking", "printer"], wifiMbps: 350, capacity: 25, priceHourly: 90, priceDaily: 449, priceMonthly: 6499, openTime: "08:00", closeTime: "21:00", secure: true },
  { host: "priya", title: "Hinjewadi Meeting Pod", description: "6-seater meeting pod near Phase 1, perfect for client calls and interviews.", type: "meeting_room", city: "Pune", area: "Hinjewadi", address: "Phase 1, Rajiv Gandhi Infotech Park, Hinjewadi", photos: [P.meeting], amenities: ["wifi", "ac", "power_backup", "parking"], wifiMbps: 200, capacity: 1, priceHourly: 600, priceDaily: 3999, openTime: "08:00", closeTime: "20:00", secure: true },
  // Delhi
  { host: "priya", title: "Connaught Place Heritage Desks", description: "Coworking in a restored colonial building at the heart of CP.", type: "hot_desk", city: "Delhi", area: "Connaught Place", address: "Block E, Inner Circle, Connaught Place", photos: [P.open, P.office1], amenities: ["wifi", "ac", "power_backup", "coffee", "printer"], wifiMbps: 250, capacity: 18, priceHourly: 130, priceDaily: 649, priceMonthly: 9499, openTime: "09:00", closeTime: "21:00", secure: true },
  { host: "rahul", title: "Hauz Khas Village Studio", description: "Creative studio space with lake views; popular with designers and writers.", type: "dedicated_desk", city: "Delhi", area: "Hauz Khas", address: "Hauz Khas Village, near Deer Park", photos: [P.team, P.desk], amenities: ["wifi", "ac", "coffee"], wifiMbps: 120, capacity: 6, priceDaily: 499, priceMonthly: 7999, openTime: "10:00", closeTime: "22:00", autoAccept: false },
  { host: "anita", title: "Saket Home Office Nook", description: "Quiet home office in a gated society with inverter backup and a private entrance.", type: "home_office", city: "Delhi", area: "Saket", address: "Saket (exact address shared after booking)", photos: [P.home, P.desk], amenities: ["wifi", "ac", "power_backup"], wifiMbps: 100, capacity: 1, priceHourly: 90, priceDaily: 449, priceMonthly: 6999, openTime: "09:00", closeTime: "18:00", rules: "Visitors not allowed. Shoes off inside.", secure: true },
  { host: "rahul", title: "Gurugram-border Executive Cabin", description: "6-seat executive cabin in Aerocity with airport-hotel style service.", type: "private_cabin", city: "Delhi", area: "Aerocity", address: "Asset 5, Aerocity, New Delhi", photos: [P.office4, P.meeting], amenities: ["wifi", "ac", "power_backup", "coffee", "parking", "printer"], wifiMbps: 800, capacity: 6, priceHourly: 750, priceDaily: 4499, priceMonthly: 79999, openTime: "07:00", closeTime: "23:00", secure: true },
];

const DAY = 86400000;
/** Midnight IST of today + offsetDays, plus hh hours. */
const dayAt = (offsetDays: number, hh = 0) => {
  const today = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
  const base = new Date(`${today}T00:00:00+05:30`).getTime();
  return new Date(base + offsetDays * DAY + hh * 3600000);
};
let codeN = 0;
const code = () => `NW-DEMO${String(++codeN).padStart(2, "0")}`;

async function main() {
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.space.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);
  const worker = await prisma.user.create({ data: { email: "worker@demo.com", name: "Aarav Mehta", role: "worker", passwordHash, phone: "+91 98200 00001" } });
  const worker2 = await prisma.user.create({ data: { email: "kavya@demo.com", name: "Kavya Iyer", role: "worker", passwordHash } });
  const hosts = {
    priya: await prisma.user.create({ data: { email: "host@demo.com", name: "Priya Sharma", role: "host", verified: true, passwordHash } }),
    rahul: await prisma.user.create({ data: { email: "rahul.host@demo.com", name: "Rahul Desai", role: "host", verified: true, passwordHash } }),
    anita: await prisma.user.create({ data: { email: "anita.host@demo.com", name: "Anita Kulkarni", role: "host", verified: false, passwordHash } }),
  };

  const created: Space[] = [];
  for (const s of spaces) {
    const { host, photos, amenities, ...rest } = s;
    created.push(
      await prisma.space.create({
        data: { ...rest, hostId: hosts[host].id, photos: JSON.stringify(photos), amenities: JSON.stringify(amenities) },
      })
    );
  }

  // Bookings: past (completed, some reviewed), upcoming confirmed, and pending requests for the host demo.
  const mk = async (
    spaceIdx: number,
    workerId: string,
    bookingType: string,
    start: Date,
    end: Date,
    units: number,
    status: string,
    seats = 1
  ) => {
    const sp = created[spaceIdx];
    const unit = bookingType === "hourly" ? sp.priceHourly : bookingType === "daily" ? sp.priceDaily : sp.priceMonthly;
    return prisma.booking.create({
      data: {
        spaceId: sp.id, workerId, bookingType, start, end, units, seats, status,
        amount: (unit ?? 0) * units * seats,
        paymentStatus: status === "declined" || status === "cancelled" ? "refunded" : "paid",
        paymentRef: `MOCKPAY-SEED-${spaceIdx}-${units}`,
        checkInCode: code(),
        checkedInAt: status === "completed" ? start : null,
      },
    });
  };

  const reviewTexts: [number, string][] = [
    [5, "Wifi was rock solid all day and the chairs are great. Felt very safe leaving my laptop for lunch."],
    [4, "Nice vibe and helpful staff. Gets a bit noisy after 5pm."],
    [5, "Exactly as listed. Speed test matched the advertised Mbps."],
    [4, "Clean, quiet, good coffee. Parking was a little tight."],
    [3, "Decent for a day pass, power backup kicked in during an outage which saved my call."],
  ];
  const reviewed = [0, 4, 5, 11, 9, 2, 1];
  for (let i = 0; i < reviewed.length; i++) {
    const idx = reviewed[i];
    const w = i % 2 === 0 ? worker : worker2;
    const b = await mk(idx, w.id, "daily", dayAt(-20 + i), dayAt(-19 + i), 1, "completed");
    const [rating, comment] = reviewTexts[i % reviewTexts.length];
    await prisma.review.create({ data: { bookingId: b.id, spaceId: created[idx].id, workerId: w.id, rating, comment } });
  }
  // Second reviews on a few spaces so averages vary
  for (const [k, idx] of [0, 4, 11].entries()) {
    const b = await mk(idx, worker2.id, "hourly", dayAt(-5 - k, 10), dayAt(-5 - k, 14), 4, "completed");
    const [rating, comment] = reviewTexts[(k + 2) % reviewTexts.length];
    await prisma.review.create({ data: { bookingId: b.id, spaceId: created[idx].id, workerId: worker2.id, rating, comment } });
  }

  // Completed but NOT yet reviewed: lets the demo worker leave a review.
  await mk(5, worker.id, "daily", dayAt(-3), dayAt(-2), 1, "completed");
  await mk(11, worker.id, "hourly", dayAt(-2, 11), dayAt(-2, 15), 4, "completed");

  // Upcoming
  await mk(0, worker.id, "daily", dayAt(2), dayAt(3), 1, "confirmed");
  await mk(4, worker.id, "monthly", dayAt(7), dayAt(37), 1, "confirmed");
  await mk(1, worker.id, "hourly", dayAt(3, 10), dayAt(3, 13), 3, "pending", 2);
  await mk(1, worker2.id, "daily", dayAt(4), dayAt(5), 1, "pending", 1);
  await mk(7, worker2.id, "daily", dayAt(1), dayAt(2), 1, "confirmed", 2);
  await mk(11, worker2.id, "hourly", dayAt(1, 9), dayAt(1, 12), 3, "confirmed", 3);
  await mk(10, worker.id, "hourly", dayAt(5, 14), dayAt(5, 16), 2, "cancelled");

  console.log(`Seeded ${await prisma.user.count()} users, ${created.length} spaces, ${await prisma.booking.count()} bookings, ${await prisma.review.count()} reviews.`);
  console.log("Demo logins (password123): worker@demo.com, host@demo.com");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
