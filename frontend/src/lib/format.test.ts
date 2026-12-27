import { describe, expect, it } from "vitest";
import { addDays, formatDate, formatDateTime, money, plural, shortMoney } from "./format";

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
