import type {
  Availability,
  Booking,
  BookingInput,
  BookingStatus,
  Earnings,
  HostBooking,
  HostSpace,
  PaymentMethod,
  Quote,
  Role,
  Space,
  SpaceDetail,
  SpaceInput,
  User,
} from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4004/api').replace(/\/$/, '');

let authToken: string | null = null;
export function setAuthToken(token: string | null) {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH';

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(`Cannot reach the server at ${API_URL}. Is the backend running?`, 0);
  }
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const err = data && typeof data === 'object' ? (data as { error?: unknown }).error : undefined;
    throw new ApiError(typeof err === 'string' ? err : `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

export type SpaceSearch = {
  q?: string;
  city?: string;
  area?: string;
  type?: string;
  bookingType?: string;
  minPrice?: number;
  maxPrice?: number;
  amenities?: string;
  minWifi?: number;
  secure?: boolean;
  verified?: boolean;
  date?: string;
  startTime?: string;
  endTime?: string;
  seats?: number;
  sort?: 'recommended' | 'price_asc' | 'price_desc' | 'rating' | 'wifi';
};

export type CheckInResult = {
  booking: Booking;
  worker: { id: string; name: string; email: string };
  space: Space;
};

export const api = {
  signup: (body: { name: string; email: string; password: string; role: Role; phone?: string }) =>
    request<{ token: string; user: User }>('POST', '/auth/signup', body),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('POST', '/auth/login', body),
  me: () => request<{ user: User }>('GET', '/auth/me'),

  spaces: (search: SpaceSearch) => request<{ spaces: Space[]; count: number }>('GET', `/spaces${qs(search)}`),
  space: (id: string) => request<{ space: SpaceDetail }>('GET', `/spaces/${encodeURIComponent(id)}`),
  availability: (id: string, date: string) =>
    request<Availability>('GET', `/spaces/${encodeURIComponent(id)}/availability${qs({ date })}`),
  createSpace: (body: SpaceInput) => request<{ space: Space }>('POST', '/spaces', body),
  updateSpace: (id: string, body: SpaceInput) => request<{ space: Space }>('PUT', `/spaces/${id}`, body),

  quote: (body: BookingInput) => request<Quote>('POST', '/bookings/quote', body),
  book: (body: BookingInput & { payment: { method: PaymentMethod } }) =>
    request<{ booking: Booking }>('POST', '/bookings', body),
  myBookings: () => request<{ bookings: Booking[] }>('GET', '/bookings/me'),
  cancelBooking: (id: string) => request<{ booking: Booking }>('POST', `/bookings/${id}/cancel`),
  review: (id: string, body: { rating: number; comment: string }) =>
    request<{ review: { id: string } }>('POST', `/bookings/${id}/review`, body),

  hostSpaces: () => request<{ spaces: HostSpace[] }>('GET', '/host/spaces'),
  hostBookings: (status?: BookingStatus) =>
    request<{ bookings: HostBooking[] }>('GET', `/host/bookings${qs({ status })}`),
  respondBooking: (id: string, action: 'accept' | 'decline') =>
    request<{ booking: HostBooking }>('PATCH', `/host/bookings/${id}`, { action }),
  setAutoAccept: (id: string, autoAccept: boolean) =>
    request<{ space: Space }>('PATCH', `/host/spaces/${id}/auto-accept`, { autoAccept }),
  checkIn: (code: string) => request<CheckInResult>('POST', '/host/checkin', { code }),
  earnings: () => request<Earnings>('GET', '/host/earnings'),
  verify: () => request<{ user: User }>('POST', '/host/verify'),
};

export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return 'Something went wrong';
}
