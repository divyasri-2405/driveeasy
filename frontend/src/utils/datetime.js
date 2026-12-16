// ---------------------------------------------------------------
// Indian Standard Time (IST) helpers.
//
// The server stores and sends every date/time as plain Indian time text
// ("YYYY-MM-DD HH:MM:SS"). These helpers read that text directly, so the
// time shown is always exactly what was booked - whatever time zone the
// browser is in. Nothing is converted through UTC.
// ---------------------------------------------------------------

export const IST_TIME_ZONE = "Asia/Kolkata";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const pad = (n) => String(n).padStart(2, "0");

// Reads "YYYY-MM-DD HH:MM[:SS]" or "YYYY-MM-DDTHH:MM[:SS]".
export function parseIST(value) {
  if (!value) return null;

  const match = String(value).match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2}))?/
  );

  if (!match) return null;

  return {
    y: Number(match[1]),
    m: Number(match[2]),
    d: Number(match[3]),
    h: match[4] === undefined ? null : Number(match[4]),
    min: match[5] === undefined ? null : Number(match[5])
  };
}

// 16 Dec 2026, 10:30 AM
export function formatDateTime(value, fallback = "Not available") {
  const p = parseIST(value);
  if (!p) return value || fallback;

  const date = `${pad(p.d)} ${MONTHS[p.m - 1]} ${p.y}`;
  if (p.h === null) return date;

  const hour12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${date}, ${pad(hour12)}:${pad(p.min)} ${p.h >= 12 ? "PM" : "AM"}`;
}

// 16 Dec 2026
export function formatDate(value, fallback = "Not available") {
  const p = parseIST(value);
  if (!p) return value || fallback;
  return `${pad(p.d)} ${MONTHS[p.m - 1]} ${p.y}`;
}

// Current Indian time as a <input type="datetime-local"> value.
export function nowISTInput() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const get = (type) => parts.find((x) => x.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

// Server value -> <input type="datetime-local"> value.
export function toInputValue(value) {
  const p = parseIST(value);
  if (!p || p.h === null) return "";
  return `${p.y}-${pad(p.m)}-${pad(p.d)}T${pad(p.h)}:${pad(p.min)}`;
}

// Number of rental days (every started 24 hours counts, minimum 1).
export function rentalDays(pickupInput, returnInput) {
  const a = parseIST(pickupInput);
  const b = parseIST(returnInput);
  if (!a || !b || a.h === null || b.h === null) return 0;

  const start = Date.UTC(a.y, a.m - 1, a.d, a.h, a.min);
  const end = Date.UTC(b.y, b.m - 1, b.d, b.h, b.min);

  return Math.max(1, Math.ceil((end - start) / 86400000));
}

export const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;
