import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { fakeServer, renderInApp } from "../test/render";
import { ActivityForm } from "./ActivityForm";

function open() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 14, 30, 45));
  const sent = fakeServer();
  renderInApp(<ActivityForm link={{ deal_id: 4 }} onClose={() => {}} />);
  return { sent, user: userEvent.setup() };
}

describe("ActivityForm", () => {
  it("starts with the time now", () => {
    open();

    expect(screen.getByLabelText("When")).toHaveValue("2026-06-15T14:30");
  });

  it("sends a time that was typed", async () => {
    const { sent, user } = open();

    fireEvent.change(screen.getByLabelText("When"), { target: { value: "2026-06-01T09:05" } });
    await user.type(screen.getByLabelText("Description"), "Earlier call");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ happened_at: "2026-06-01T09:05" });
  });

  it("needs a description", async () => {
    const { sent, user } = open();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByLabelText("Description")).toBeInvalid();
    expect(sent).toEqual([]);
  });

  it("sends the activity for the record it was logged from", async () => {
    const { sent, user } = open();

    await user.selectOptions(screen.getByLabelText("Type"), "Call");
    await user.type(screen.getByLabelText("Description"), "Agreed terms");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      method: "POST",
      path: "/activities",
      body: {
        type: "call",
        contact_id: null,
        deal_id: 4,
        description: "Agreed terms",
        // To the second, though the input shows minutes.
        happened_at: "2026-06-15T14:30:45.000",
        follow_up_date: null,
        done: false,
      },
    });
  });
});
