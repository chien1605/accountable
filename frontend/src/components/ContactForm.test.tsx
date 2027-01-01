import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Contact } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { ContactForm } from "./ContactForm";

const ADA: Contact = {
  id: 3,
  name: "Ada",
  status: "qualified",
  email: "ada@acme.example",
  phone: "555 0100",
  job_title: "Engineer",
  organization_id: 1,
  organization_name: "Acme",
};

function open(contact?: Contact, answers: Record<string, unknown> = {}) {
  const sent = fakeServer({ "GET /organizations": [{ id: 1, name: "Acme" }], ...answers });
  const onClose = vi.fn();
  renderInApp(<ContactForm contact={contact} onClose={onClose} />);
  return { sent, onClose, user: userEvent.setup() };
}

describe("ContactForm", () => {
  it("adds a contact as a lead with what was typed, then closes", async () => {
    const { user, sent, onClose } = open();
    await screen.findByRole("option", { name: "Acme" });

    await user.type(screen.getByLabelText("Name"), "Grace");
    await user.type(screen.getByLabelText("Job title"), "Admiral");
    await user.type(screen.getByLabelText("Email"), "grace@navy.example");
    await user.type(screen.getByLabelText("Phone"), "555 0199");
    await user.selectOptions(screen.getByLabelText("Organization"), "Acme");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toContainEqual({
      method: "POST",
      path: "/contacts",
      body: {
        name: "Grace",
        status: "lead",
        email: "grace@navy.example",
        phone: "555 0199",
        job_title: "Admiral",
        organization_id: 1,
      },
    });
  });

  it("starts with the stored values, and can take the organization away", async () => {
    const { user, sent, onClose } = open(ADA);
    await screen.findByRole("option", { name: "Acme" });
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    expect(screen.getByLabelText("Status")).toHaveValue("qualified");
    expect(screen.getByLabelText("Organization")).toHaveValue("1");

    await user.selectOptions(screen.getByLabelText("Organization"), "None");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toContainEqual({
      method: "PUT",
      path: "/contacts/3",
      body: {
        name: "Ada",
        status: "qualified",
        email: "ada@acme.example",
        phone: "555 0100",
        job_title: "Engineer",
        organization_id: null,
      },
    });
  });

  it("stays open with what was typed when the save is refused, and says why", async () => {
    const { user, onClose } = open(undefined, {
      "POST /contacts": new Response(JSON.stringify({ detail: "Name is too long" }), { status: 422 }),
    });

    await user.type(screen.getByLabelText("Name"), "Grace");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Name is too long");
    expect(screen.getByLabelText("Name")).toHaveValue("Grace");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("says when the organizations cannot be loaded", async () => {
    open(undefined, { "GET /organizations": new Response("", { status: 400 }) });

    expect(await screen.findByRole("alert")).toHaveTextContent("Check that the app is still running");
  });
});
