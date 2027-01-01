import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Activity } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { ActivityForm } from "./ActivityForm";

const STORED: Activity = {
  id: 5,
  type: "email",
  contact_id: null,
  deal_id: 4,
  description: "Sent the quote",
  happened_at: "2026-06-10T09:00:42",
  follow_up_date: "2026-06-20",
  done: true,
};

function open(activity?: Activity, answers: Record<string, unknown> = {}) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 14, 30, 45));
  const sent = fakeServer(answers);
  const onClose = vi.fn();
  renderInApp(<ActivityForm activity={activity} link={{ deal_id: 4 }} onClose={onClose} />);
  return { sent, onClose, user: userEvent.setup() };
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

  it("offers to mark a follow-up done only once it has a date", async () => {
    const { sent, user } = open();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Follow-up date (optional)"), {
      target: { value: "2026-06-22" },
    });
    expect(screen.getByRole("checkbox", { name: "Follow-up done" })).not.toBeChecked();
    await user.type(screen.getByLabelText("Description"), "Call back");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ follow_up_date: "2026-06-22", done: false });
  });

  it("shows a stored activity as it is", () => {
    open(STORED);

    expect(screen.getByRole("dialog", { name: "Edit activity" })).toBeInTheDocument();
    expect(screen.getByLabelText("Type")).toHaveValue("email");
    expect(screen.getByLabelText("When")).toHaveValue("2026-06-10T09:00");
    expect(screen.getByLabelText("Description")).toHaveValue("Sent the quote");
    expect(screen.getByLabelText("Follow-up date (optional)")).toHaveValue("2026-06-20");
    expect(screen.getByRole("checkbox", { name: "Follow-up done" })).toBeChecked();
  });

  it("reopens a follow-up that is unticked", async () => {
    const { sent, onClose, user } = open(STORED);

    await user.click(screen.getByRole("checkbox", { name: "Follow-up done" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([
      {
        method: "PUT",
        path: "/activities/5",
        body: {
          type: "email",
          contact_id: null,
          deal_id: 4,
          description: "Sent the quote",
          // The time keeps its seconds when it is not changed.
          happened_at: "2026-06-10T09:00:42",
          follow_up_date: "2026-06-20",
          done: false,
        },
      },
    ]);
  });

  it("sends no follow-up date once it is cleared", async () => {
    const { sent, user } = open(STORED);

    fireEvent.change(screen.getByLabelText("Follow-up date (optional)"), { target: { value: "" } });
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ follow_up_date: null });
  });

  it("stays open with what was typed when saving fails", async () => {
    const refused = new Response(JSON.stringify({ detail: "Description is too long" }), { status: 422 });
    const { onClose, user } = open(undefined, { "POST /activities": refused });

    await user.type(screen.getByLabelText("Description"), "A long story");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Description is too long");
    expect(screen.getByLabelText("Description")).toHaveValue("A long story");
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([
    ["Cancel", (user: UserEvent) => user.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
  ])("closes without saving on %s", async (_, leave) => {
    const { sent, onClose, user } = open(STORED);

    await leave(user);

    expect(onClose).toHaveBeenCalled();
    expect(sent).toEqual([]);
  });
});
