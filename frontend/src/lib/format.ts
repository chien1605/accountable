// Money and dates. Dates are strings such as 2026-12-27, read by their parts:
// `new Date("2026-12-27")` means midnight in UTC, which is the day before west of it.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function money(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

/** For charts: $950, $67.3k, $1.2M. */
export function shortMoney(value: number): string {
  const [size, unit] = value >= 1_000_000 ? [1_000_000, "M"] : [1000, "k"];
  if (value < 1000) return money(value);
  return `$${(value / size).toFixed(1).replace(/\.0$/, "")}${unit}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** A local day as YYYY-MM-DD. */
export function isoDay(day: Date): string {
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

export function today(): string {
  return isoDay(new Date());
}

/**
 * The local time now, to the millisecond. To the minute, an entry logged just after a
 * change of stage would be listed before it.
 */
export function nowLocal(): string {
  const now = new Date();
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join(":");
  return `${isoDay(now)}T${time}.${String(now.getMilliseconds()).padStart(3, "0")}`;
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return isoDay(new Date(year, month - 1, day + days));
}

export function monthName(iso: string): string {
  return MONTHS[Number(iso.slice(5, 7)) - 1];
}

/** Sunday 27 December 2026. */
export function formatLongDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return `${weekday} ${day} ${LONG_MONTHS[month - 1]} ${year}`;
}

/** 16 Jan, or 16 Jan 2027 when it is not this year. Takes a date or a date and time. */
export function formatDate(iso: string, now: string = today()): string {
  const year = iso.slice(0, 4);
  const short = `${Number(iso.slice(8, 10))} ${monthName(iso)}`;
  return year === now.slice(0, 4) ? short : `${short} ${year}`;
}

export function formatDateTime(iso: string, now: string = today()): string {
  return `${formatDate(iso, now)}, ${iso.slice(11, 16)}`;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
