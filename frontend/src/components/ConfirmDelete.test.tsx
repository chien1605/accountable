import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Resource } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { ConfirmDelete } from "./ConfirmDelete";

function ask(resource: Resource, impact?: object, answers: Record<string, unknown> = {}) {
  const sent = fakeServer({ [`GET /${resource}/3/delete-impact`]: impact, ...answers });
  const onClose = vi.fn();
  const onDeleted = vi.fn();
  renderInApp(
    <ConfirmDelete resource={resource} id={3} title="Delete it?" onClose={onClose} onDeleted={onDeleted} />,
  );
  return { sent, onClose, onDeleted };
}

const failure = (status: number, detail: string) => new Response(JSON.stringify({ detail }), { status });

describe("ConfirmDelete", () => {
  it.each([
    [
      "organizations",
      { deleted: { deals: 2, activities: 5 }, kept: { contacts: 3 } },
      ["This also deletes 2 deals and 5 activities.", "3 contacts stay, with no organization."],
    ],
    [
      "contacts",
      { deleted: { activities: 1 }, kept: { deals: 1 } },
      ["This also deletes 1 activity.", "1 deal stays, with no main contact."],
    ],
    ["deals", { deleted: { activities: 4 }, kept: {} }, ["This also deletes 4 activities."]],
    ["deals", { deleted: { activities: 0 }, kept: {} }, ["Nothing else is deleted."]],
    [
      "organizations",
      { deleted: { deals: 1, activities: 0 }, kept: { contacts: 1 } },
      ["This also deletes 1 deal.", "1 contact stays, with no organization."],
    ],
    ["contacts", { deleted: { activities: 0 }, kept: { deals: 2 } }, ["2 deals stay, with no main contact."]],
  ] as const)("says what deleting from %s takes with it", async (resource, impact, lines) => {
    ask(resource, impact);

    for (const line of lines) expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("deletes only once it is confirmed", async () => {
    const { sent } = ask("deals", { deleted: { activities: 0 }, kept: {} });
    await screen.findByText("Nothing else is deleted.");
    expect(sent.map((request) => request.method)).toEqual(["GET"]);

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(sent).toContainEqual({ method: "DELETE", path: "/deals/3", body: undefined }));
  });

  it("has nothing to count for an activity", () => {
    const { sent } = ask("activities");

    expect(screen.getByText("Only this activity is deleted.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
    expect(sent).toEqual([]);
  });

  it("cannot be confirmed while it is still counting", async () => {
    ask("deals", { deleted: { activities: 0 }, kept: {} });

    expect(screen.getByText("Counting what is linked to it")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();

    await screen.findByText("Nothing else is deleted.");
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
  });

  it("says why when counting fails, and cannot be confirmed", async () => {
    ask("deals", failure(404, "Deal not found"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Deal not found");
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
  });

  it("closes and passes on that the record is gone", async () => {
    const { onClose, onDeleted } = ask("activities");

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
  });

  it("stays open and says why when deleting fails", async () => {
    const { onClose, onDeleted } = ask("activities", undefined, {
      "DELETE /activities/3": failure(500, "The disk is full"),
    });

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The disk is full");
    expect(onClose).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("deletes nothing when cancelled", async () => {
    const { sent, onClose, onDeleted } = ask("activities");

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(sent).toEqual([]);
  });
});
