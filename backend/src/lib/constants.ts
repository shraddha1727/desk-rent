export const SPACE_TYPES = ["hot_desk", "dedicated_desk", "private_cabin", "meeting_room", "home_office"] as const;
export const AMENITIES = ["wifi", "ac", "power_backup", "coffee", "parking", "printer"] as const;
export const BOOKING_TYPES = ["hourly", "daily", "monthly"] as const;
export const ACTIVE_STATUSES = ["pending", "confirmed"];
export const PLATFORM_FEE_PCT = 10;
// All dates/times are interpreted in India Standard Time.
export const TZ_OFFSET = "+05:30";
