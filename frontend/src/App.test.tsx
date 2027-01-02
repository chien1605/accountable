import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Dashboard } from "./api/types";
import { App } from "./App";
import { fakeServer, renderInApp } from "./test/render";

const NOTHING_YET: Dashboard = {
  today: "2026-06-15",
  open_count: 0,
  open_value: 0,
  expected_revenue: 0,
  won_this_month: 0,
  won_last_month: 0,
  monthly: [
    { month: "2026-05", revenue: 0, count: 0 },
    { month: "2026-06", revenue: 0, count: 0 },
  ],
  stages: [],
  funnel: [],
  follow_ups: [],
  recent: [],
};

function open(path: string) {
  fakeServer({
    "GET /dashboard": NOTHING_YET,
    "GET /organizations": [],
    "GET /contacts": [],
    "GET /deals": [],
  });
  renderInApp(<App />, path);
  return userEvent.setup();
}

const sidebar = () => within(screen.getByRole("navigation"));
const title = (name: string) => screen.findByRole("heading", { level: 1, name });

describe("App", () => {
  it("opens on the dashboard, with the five sections and the tagline beside it", async () => {
    open("/");

    expect(await title("Dashboard")).toBeInTheDocument();
    expect(
      sidebar()
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
    expect(sidebar().getByText("Know what to do next.")).toBeInTheDocument();
  });

  it.each(["Organizations", "Contacts", "Deals", "Pipeline"])(
    "goes to %s and marks it as where you are",
    async (section) => {
      const user = open("/nowhere");

      await user.click(sidebar().getByRole("link", { name: section }));

      expect(await title(section)).toBeInTheDocument();
      expect(sidebar().getByRole("link", { name: section })).toHaveAttribute("aria-current", "page");
      expect(sidebar().getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    },
  );

  it("goes back to the dashboard", async () => {
    const user = open("/contacts");

    await user.click(sidebar().getByRole("link", { name: "Dashboard" }));

    expect(await title("Dashboard")).toBeInTheDocument();
  });

  it("says when there is no page at an address", () => {
    open("/nowhere");

    expect(screen.getByRole("main")).toHaveTextContent("There is no page at this address.");
  });

  it.each(["/", "/nowhere"])("has the light and dark toggle in the sidebar at %s", (path) => {
    open(path);

    expect(sidebar().getByRole("button", { name: "Dark mode" })).toBeInTheDocument();
  });
});
