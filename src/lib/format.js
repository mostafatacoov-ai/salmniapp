// Number and date formatting in Egyptian locale conventions (works on server and client).
const TIME_ZONE = "Africa/Cairo";

function locale(lang) {
  return lang === "ar" ? "ar-EG" : "en-GB";
}

export function formatMoney(value, lang) {
  return new Intl.NumberFormat(locale(lang), {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function formatNumber(value, lang) {
  return new Intl.NumberFormat(locale(lang)).format(Number(value) || 0);
}

export function formatDate(value, lang, options = {}) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeZone: TIME_ZONE, ...options }).format(date);
}

export function formatDateTime(value, lang) {
  return formatDate(value, lang, { dateStyle: "medium", timeStyle: "short" });
}

// Value for <input type="date"> (yyyy-mm-dd), using Cairo time.
export function toDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

// Value for <input type="datetime-local"> (yyyy-mm-ddThh:mm), using Cairo time.
export function toDateTimeInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

// Converts a datetime-local value typed in Cairo time to an ISO string.
export function cairoLocalToISO(value) {
  if (!value || typeof value !== "string") return null;
  const [datePart, timePart = "00:00"] = value.split("T");
  const [y, m, d] = (datePart || "").split("-").map(Number);
  const [hh, mm] = (timePart || "00:00").split(":").map(Number);
  if (![y, m, d, hh, mm].every(Number.isFinite)) return null;
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  if (Number.isNaN(guess)) return null;
  // Find Cairo's offset at that moment and correct for it.
  const asCairo = new Date(new Date(guess).toLocaleString("en-US", { timeZone: TIME_ZONE }));
  const asUtc = new Date(new Date(guess).toLocaleString("en-US", { timeZone: "UTC" }));
  const result = new Date(guess - (asCairo - asUtc));
  return Number.isNaN(result.getTime()) ? null : result.toISOString();
}

export function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}
