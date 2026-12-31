export type Role = "worker" | "host";
export type BookingType = "hourly" | "daily" | "monthly";
export type BookingStatus = "pending" | "confirmed" | "declined" | "cancelled" | "completed";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  verified: boolean;
  phone: string | null;
  createdAt: string;
}

export interface Space {
  id: string;
  hostId: string;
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
  priceHourly: number | null;
  priceDaily: number | null;
  priceMonthly: number | null;
  openTime: string;
  closeTime: string;
  rules: string;
  secure: boolean;
  autoAccept: boolean;
  active: boolean;
  createdAt: string;
  host?: { id: string; name: string; verified: boolean };
  rating: number | null;
  reviewCount: number;
  seatsLeft?: number | null;
  bookingCount?: number;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  author: string;
}

export interface SpaceDetail extends Space {
  hostSince: string;
  reviews: Review[];
}

export interface Booking {
  id: string;
  spaceId: string;
  workerId: string;
  bookingType: BookingType;
  start: string;
  end: string;
  seats: number;
  units: number;
  amount: number;
  status: BookingStatus;
  paymentStatus: "paid" | "refunded";
  paymentRef: string;
  checkInCode: string;
  checkedInAt: string | null;
  note: string;
  createdAt: string;
  space: Space;
  review: { id: string; rating: number; comment: string } | null;
}

export interface HostBooking extends Omit<Booking, "space" | "review"> {
  space: { id: string; title: string; city: string; area: string };
  worker: { id: string; name: string; email: string };
}

export interface Quote {
  start: string;
  end: string;
  units: number;
  unitPrice: number;
  amount: number;
  seatsLeft: number;
  available: boolean;
  autoAccept: boolean;
}

export interface Availability {
  date: string;
  capacity: number;
  openTime: string;
  closeTime: string;
  dayFree: number;
  slots: { start: string; end: string; seatsFree: number }[];
}

export interface Earnings {
  currency: string;
  gross: number;
  platformFeePct: number;
  platformFee: number;
  net: number;
  paidOut: number;
  upcoming: number;
  bookingCount: number;
  pendingRequests: number;
  bySpace: { spaceId: string; title: string; bookings: number; gross: number }[];
  byMonth: { month: string; amount: number }[];
}
