import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Resource } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { ConfirmDelete } from "./ConfirmDelete";

function ask(resource: Resource, impact?: object) {
  const sent = fakeServer({ [`GET /${resource}/3/delete-impact`]: impact });
  renderInApp(<ConfirmDelete resource={resource} id={3} title="Delete it?" onClose={() => {}} />);
  return sent;
}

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
  ] as const)("says what deleting from %s takes with it", async (resource, impact, lines) => {
    ask(resource, impact);

    for (const line of lines) expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("deletes only once it is confirmed", async () => {
    const sent = ask("deals", { deleted: { activities: 0 }, kept: {} });
    await screen.findByText("Nothing else is deleted.");
    expect(sent.map((request) => request.method)).toEqual(["GET"]);

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() =>
      expect(sent).toContainEqual({ method: "DELETE", path: "/deals/3", body: undefined }),
    );
  });

  it("has nothing to count for an activity", () => {
    const sent = ask("activities");

    expect(screen.getByText("Only this activity is deleted.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
    expect(sent).toEqual([]);
  });
});
