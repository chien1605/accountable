import { describe, expect, it, vi } from "vitest";
import {
  addDays,
  formatDate,
  formatDateTime,
  formatLongDate,
  isoDay,
  money,
  monthName,
  nowLocal,
  plural,
  shortMoney,
  today,
} from "./format";

describe("money", () => {
  it("shows dollars with thousands separators", () => {
    expect(money(12500)).toBe("$12,500");
    expect(money(0)).toBe("$0");
    expect(money(3086.25)).toBe("$3,086");
  });

  it("has a short form for charts", () => {
    expect(shortMoney(950)).toBe("$950");
    expect(shortMoney(67_300)).toBe("$67.3k");
    expect(shortMoney(80_000)).toBe("$80k");
    expect(shortMoney(1_250_000)).toBe("$1.3M");
  });

  it("shortens from a thousand and from a million", () => {
    expect(shortMoney(0)).toBe("$0");
    expect(shortMoney(999)).toBe("$999");
    expect(shortMoney(1000)).toBe("$1k");
    expect(shortMoney(1_000_000)).toBe("$1M");
  });
});

describe("dates", () => {
  it("shows the same day that was stored", () => {
    expect(formatDate("2026-12-27", "2026-06-01")).toBe("27 Dec");
    expect(formatDate("2026-01-01", "2026-06-01")).toBe("1 Jan");
    expect(formatDateTime("2026-03-05T00:05:00", "2026-06-01")).toBe("5 Mar, 00:05");
  });

  it("adds the year when it is not this one", () => {
    expect(formatDate("2027-02-12", "2026-12-27")).toBe("12 Feb 2027");
  });

  it("writes the dashboard's date in full", () => {
    expect(formatLongDate("2026-12-27")).toBe("Sunday 27 December 2026");
    expect(formatLongDate("2027-01-01")).toBe("Friday 1 January 2027");
  });

  it("names months for the charts", () => {
    expect(monthName("2026-01")).toBe("Jan");
    expect(monthName("2026-12")).toBe("Dec");
  });

  it("takes today and now from the computer's local clock", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 0, 5, 23, 7, 3, 5));

    expect(today()).toBe("2026-01-05");
    expect(nowLocal()).toBe("2026-01-05T23:07:03.005");
    expect(isoDay(new Date(2026, 8, 9, 0, 0))).toBe("2026-09-09");
  });

  it("counts days across months and years", () => {
    expect(addDays("2026-12-27", 30)).toBe("2027-01-26");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("plural", () => {
  it("matches the number", () => {
    expect(plural(1, "deal")).toBe("1 deal");
    expect(plural(0, "deal")).toBe("0 deals");
    expect(plural(2, "activity", "activities")).toBe("2 activities");
  });
});
