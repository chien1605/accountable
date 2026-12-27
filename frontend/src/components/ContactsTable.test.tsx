import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Contact, Status } from "../api/types";
import { renderInApp } from "../test/render";
import { ContactsTable } from "./ContactsTable";

function contact(id: number, name: string, status: Status): Contact {
  return {
    id,
    name,
    status,
    email: "",
    phone: "",
    job_title: "",
    organization_id: null,
    organization_name: null,
  };
}

const CONTACTS = [
  contact(1, "Ada", "lead"),
  contact(2, "Grace", "qualified"),
  contact(3, "Joan", "customer"),
  contact(4, "Mary", "lead"),
];

function names(): string[] {
  return screen.queryAllByRole("link").map((link) => link.textContent!.slice(1));
}

describe("ContactsTable", () => {
  it("filters by status", async () => {
    const user = userEvent.setup();
    renderInApp(<ContactsTable contacts={CONTACTS} />);
    const filter = within(screen.getByRole("group", { name: "Filter by status" }));
    expect(names()).toEqual(["Ada", "Grace", "Joan", "Mary"]);

    for (const [status, expected] of [
      ["Lead", ["Ada", "Mary"]],
      ["Qualified", ["Grace"]],
      ["Customer", ["Joan"]],
      ["All", ["Ada", "Grace", "Joan", "Mary"]],
    ] as const) {
      await user.click(filter.getByRole("button", { name: status }));
      expect(names()).toEqual(expected);
    }
  });

  it("searches within the filtered contacts, and says when none are left", async () => {
    const user = userEvent.setup();
    renderInApp(<ContactsTable contacts={CONTACTS} />);

    await user.click(screen.getByRole("button", { name: "Lead" }));
    await user.type(screen.getByRole("searchbox"), "mar");
    expect(names()).toEqual(["Mary"]);

    await user.type(screen.getByRole("searchbox"), "x");
    expect(screen.getByText("No contacts match.")).toBeInTheDocument();
  });
});
