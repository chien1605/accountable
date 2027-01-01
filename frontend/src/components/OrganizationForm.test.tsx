import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Organization } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { OrganizationForm } from "./OrganizationForm";

const ACME: Organization = {
  id: 1,
  name: "Acme",
  website: "acme.example",
  industry: "Mining",
  notes: "Met at the fair",
};

function open(organization?: Organization, answers: Record<string, unknown> = {}) {
  const sent = fakeServer(answers);
  const onClose = vi.fn();
  renderInApp(<OrganizationForm organization={organization} onClose={onClose} />);
  return { sent, onClose, user: userEvent.setup() };
}

describe("OrganizationForm", () => {
  it("adds an organization with what was typed, then closes", async () => {
    const { user, sent, onClose } = open();

    await user.type(screen.getByLabelText("Name"), "Birch");
    await user.type(screen.getByLabelText("Industry"), "Forestry");
    await user.type(screen.getByLabelText("Website"), "birch.example");
    await user.type(screen.getByLabelText("Notes"), "Call in spring");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toContainEqual({
      method: "POST",
      path: "/organizations",
      body: { name: "Birch", industry: "Forestry", website: "birch.example", notes: "Call in spring" },
    });
  });

  it("starts with the stored values and saves over them", async () => {
    const { user, sent, onClose } = open(ACME);
    expect(screen.getByLabelText("Website")).toHaveValue("acme.example");
    expect(screen.getByLabelText("Notes")).toHaveValue("Met at the fair");

    await user.clear(screen.getByLabelText("Notes"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toContainEqual({
      method: "PUT",
      path: "/organizations/1",
      body: { name: "Acme", website: "acme.example", industry: "Mining", notes: "" },
    });
  });

  it("stays open with what was typed when the save is refused, and says why", async () => {
    const { user, onClose } = open(undefined, {
      "POST /organizations": new Response(JSON.stringify({ detail: "Name is too long" }), { status: 422 }),
    });

    await user.type(screen.getByLabelText("Name"), "Birch");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Name is too long");
    expect(screen.getByLabelText("Name")).toHaveValue("Birch");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("sends nothing without a name", async () => {
    const { user, sent, onClose } = open();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(sent).toEqual([]);
    expect(onClose).not.toHaveBeenCalled();
  });
});
