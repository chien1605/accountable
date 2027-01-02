import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "./ThemeToggle";

const page = document.documentElement;

afterEach(() => {
  delete page.dataset.theme;
  page.removeAttribute("style");
  localStorage.clear();
});

const button = (name: "Dark mode" | "Light mode") => screen.getByRole("button", { name });

describe("ThemeToggle", () => {
  it("offers dark mode on a light page", () => {
    render(<ThemeToggle />);

    expect(button("Dark mode")).toBeInTheDocument();
  });

  it("switches to dark and back, and stores each choice", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(button("Dark mode"));

    expect(page.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");

    await user.click(button("Light mode"));

    expect(page.dataset.theme).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(button("Dark mode")).toBeInTheDocument();
  });

  it("offers light mode on a page that is already dark", () => {
    page.dataset.theme = "dark";

    render(<ThemeToggle />);

    expect(button("Light mode")).toBeInTheDocument();
  });

  it("leaves no dark colour scheme behind from the page's first script", async () => {
    page.dataset.theme = "dark";
    page.style.colorScheme = "dark";
    render(<ThemeToggle />);

    await userEvent.click(button("Light mode"));

    expect(page.style.colorScheme).toBe("");
  });
});
