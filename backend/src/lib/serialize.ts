import type { Space, User } from "@prisma/client";

export function parseJsonArray(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function publicUser(u: Pick<User, "id" | "email" | "name" | "role" | "verified" | "phone" | "createdAt">) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, verified: u.verified, phone: u.phone, createdAt: u.createdAt };
}

export function serializeSpace(
  s: Space & { host?: Pick<User, "id" | "name" | "verified"> | null; reviews?: { rating: number }[] }
) {
  const { photos, amenities, reviews, host, ...rest } = s;
  const ratings = reviews?.map((r) => r.rating) ?? [];
  return {
    ...rest,
    photos: parseJsonArray(photos),
    amenities: parseJsonArray(amenities),
    host: host ? { id: host.id, name: host.name, verified: host.verified } : undefined,
    rating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
    reviewCount: ratings.length,
  };
}
