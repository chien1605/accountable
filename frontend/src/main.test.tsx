import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fakeServer } from "./test/render";

describe("main", () => {
  it("starts the app in the page, showing what is at the browser's address", async () => {
    fakeServer({
      "GET /contacts": [{ id: 1, name: "Ada", status: "lead", email: "", job_title: "" }],
    });
    window.history.pushState({}, "", "/contacts");
    document.body.innerHTML = '<div id="root"></div>';

    await act(() => import("./main"));

    expect(await screen.findByRole("link", { name: "Ada" })).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });
});
