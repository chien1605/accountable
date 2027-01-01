import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FollowUpChip } from "./FollowUpChip";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

describe("FollowUpChip", () => {
  it.each([
    { done: false, overdue: true, words: "Overdue 12 Jun" },
    { done: false, overdue: false, words: "Due 12 Jun" },
    { done: true, overdue: false, words: "Followed up 12 Jun" },
    // Once done it no longer counts as overdue.
    { done: true, overdue: true, words: "Followed up 12 Jun" },
  ])("says $words when done is $done and overdue is $overdue", ({ done, overdue, words }) => {
    const { container } = render(<FollowUpChip date="2026-06-12" done={done} overdue={overdue} />);

    expect(container.textContent).toBe(words);
  });
});
