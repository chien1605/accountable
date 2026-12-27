import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { formatDate, money } from "../lib/format";
import { DataTable, type Column } from "./DataTable";

type Row = { id: number; name: string; value: number; due: string };

const ROWS: Row[] = [
  { id: 1, name: "beta 10", value: 900, due: "2027-01-05" },
  { id: 2, name: "Alpha", value: 12500, due: "2026-11-20" },
  { id: 3, name: "beta 9", value: 1000, due: "2026-03-01" },
];

const COLUMNS: Column<Row>[] = [
  { header: "Name", value: (row) => row.name },
  {
    header: "Value",
    value: (row) => row.value,
    cell: (row) => money(row.value),
    search: (row) => `${row.value} ${money(row.value)}`,
    numeric: true,
  },
  {
    header: "Due",
    value: (row) => row.due,
    cell: (row) => formatDate(row.due, "2026-06-01"),
    search: (row) => formatDate(row.due, "2026-06-01"),
  },
];

function show(rows: Row[] = ROWS) {
  const actions = { onAdd: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
  render(
    <DataTable
      noun="thing"
      plural="things"
      rows={rows}
      columns={COLUMNS}
      rowName={(row) => row.name}
      {...actions}
    />,
  );
  return { user: userEvent.setup(), ...actions };
}

function names(): string[] {
  const [, ...rows] = screen.getAllByRole("row");
  return rows.map((row) => within(row).getAllByRole("cell")[0].textContent!);
}

describe("DataTable", () => {
  it.each([
    ["Name", ["Alpha", "beta 9", "beta 10"]],
    ["Value", ["beta 10", "beta 9", "Alpha"]],
    ["Due", ["beta 9", "Alpha", "beta 10"]],
  ])("sorts by the value of %s, up then down", async (heading, expected) => {
    const { user } = show();

    await user.click(screen.getByRole("button", { name: heading }));
    expect(names()).toEqual(expected);

    await user.click(screen.getByRole("button", { name: heading }));
    expect(names()).toEqual([...expected].reverse());
  });

  it("searches every column, as shown and as stored", async () => {
    const { user } = show();
    const search = screen.getByRole("searchbox", { name: "Search things" });

    await user.type(search, "ALPHA");
    expect(names()).toEqual(["Alpha"]);

    for (const text of ["12,500", "12500", "20 nov"]) {
      await user.clear(search);
      await user.type(search, text);
      expect(names()).toEqual(["Alpha"]);
    }

    await user.clear(search);
    await user.type(search, "zebra");
    expect(screen.getByText("No things match.")).toBeInTheDocument();
  });

  it("offers add, edit and delete", async () => {
    const { user, onAdd, onEdit, onDelete } = show();

    await user.click(screen.getByRole("button", { name: "Add thing" }));
    await user.click(screen.getByRole("button", { name: "Edit Alpha" }));
    await user.click(screen.getByRole("button", { name: "Delete beta 9" }));

    expect(onAdd).toHaveBeenCalledOnce();
    expect(onEdit).toHaveBeenCalledWith(ROWS[1]);
    expect(onDelete).toHaveBeenCalledWith(ROWS[2]);
  });

  it("says when it is empty, and still offers to add", () => {
    show([]);

    expect(screen.getByText("No things yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add thing" })).toBeEnabled();
  });
});
