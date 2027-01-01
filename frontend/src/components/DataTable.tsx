import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic, alphanumeric: sortFn_alphanumeric },
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
});

export type Column<T> = {
  header: string;
  /** What the column sorts by. */
  value: (row: T) => string | number;
  /** What the cell shows, when not the value. */
  cell?: (row: T) => ReactNode;
  /** What the search box looks at, when not the value. */
  search?: (row: T) => string;
  /** A number: sorted by size and aligned to the right. */
  numeric?: boolean;
  /** Sorted by a number that stands for an order, and aligned like text. */
  ranked?: boolean;
};

type Props<T> = {
  /** A heading, for tables on record pages. */
  title?: string;
  noun: string;
  plural: string;
  rows: T[];
  /** Keep these the same between renders. */
  columns: Column<T>[];
  rowName: (row: T) => string;
  onAdd: () => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  filters?: ReactNode;
  /** Said instead of "nothing yet" when a filter left no rows. */
  filtered?: boolean;
  rowClass?: (row: T) => string | undefined;
};

export function DataTable<T extends { id: number }>({
  title,
  noun,
  plural,
  rows,
  columns,
  rowName,
  onAdd,
  onEdit,
  onDelete,
  filters,
  filtered,
  rowClass,
}: Props<T>) {
  const [search, setSearch] = useState("");
  const definitions = useMemo<ColumnDef<typeof features, T>[]>(
    () =>
      columns.map((column) => ({
        id: column.header,
        accessorFn: (row: T) => column.value(row),
        sortFn: column.numeric || column.ranked ? "basic" : "alphanumeric",
        sortDescFirst: false,
      })),
    [columns],
  );
  const table = useTable({
    features,
    columns: definitions,
    data: rows,
    getRowId: (row) => String(row.id),
    enableSortingRemoval: false,
    state: { globalFilter: search.trim().toLowerCase() },
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: (row, columnId, wanted: string) => {
      const column = columns.find((one) => one.header === columnId)!;
      const text = column.search?.(row.original) ?? String(column.value(row.original));
      return text.toLowerCase().includes(wanted);
    },
  });
  const shown = table.getRowModel().rows;

  return (
    <section className="panel" aria-label={title ?? plural}>
      <div className="toolbar">
        {title && <h2>{title}</h2>}
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label={`Search ${plural}`}
            placeholder={`Search ${plural}`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {filters}
        <button type="button" className="button primary push" onClick={onAdd}>
          <Plus size={16} aria-hidden="true" />
          Add {noun}
        </button>
      </div>
      <table className="table">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header, i) => {
                const sorted = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    className={columns[i].numeric ? "numeric" : undefined}
                    aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                  >
                    <button type="button" onClick={header.column.getToggleSortingHandler()}>
                      {columns[i].header}
                      {sorted === "asc" && <ArrowUp size={13} aria-hidden="true" />}
                      {sorted === "desc" && <ArrowDown size={13} aria-hidden="true" />}
                    </button>
                  </th>
                );
              })}
              <th className="row-actions">
                <span className="hidden">Actions</span>
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr key={row.id} className={rowClass?.(row.original)}>
              {columns.map((column) => (
                <td key={column.header} className={column.numeric ? "numeric" : undefined}>
                  {column.cell ? column.cell(row.original) : column.value(row.original)}
                </td>
              ))}
              <td className="row-actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Edit ${rowName(row.original)}`}
                  onClick={() => onEdit(row.original)}
                >
                  <Pencil size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button remove"
                  aria-label={`Delete ${rowName(row.original)}`}
                  onClick={() => onDelete(row.original)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length === 0 && (
        <p className="empty">{search || filtered ? `No ${plural} match.` : `No ${plural} yet.`}</p>
      )}
    </section>
  );
}
