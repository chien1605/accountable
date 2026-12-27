import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { Deal, DealInput } from "../api/types";
import { formatDate, money } from "../lib/format";
import { STAGES } from "../lib/stages";
import { ConfirmDelete } from "./ConfirmDelete";
import { DataTable, type Column } from "./DataTable";
import { DealForm } from "./DealForm";
import { LateChip, StageTag } from "./Tags";

const ORGANIZATION: Column<Deal> = {
  header: "Organization",
  value: (row) => row.organization_name,
  cell: (row) => (
    <Link className="link" to={`/organizations/${row.organization_id}`}>
      {row.organization_name}
    </Link>
  ),
};

const COLUMNS: Column<Deal>[] = [
  {
    header: "Name",
    value: (row) => row.name,
    cell: (row) => (
      <Link className="name" to={`/deals/${row.id}`}>
        {row.name}
      </Link>
    ),
  },
  ORGANIZATION,
  {
    header: "Stage",
    value: (row) => STAGES.indexOf(row.stage),
    cell: (row) => <StageTag stage={row.stage} />,
    search: (row) => row.stage,
    ranked: true,
  },
  {
    header: "Value",
    value: (row) => row.value,
    cell: (row) => money(row.value),
    search: (row) => `${row.value} ${money(row.value)}`,
    numeric: true,
  },
  {
    header: "Probability",
    value: (row) => row.probability,
    cell: (row) => `${row.probability}%`,
    search: (row) => `${row.probability}%`,
    numeric: true,
  },
  {
    header: "Close date",
    value: (row) => row.close_date,
    cell: (row) => (
      <span className="tag">
        {formatDate(row.close_date)}
        {row.late && <LateChip />}
      </span>
    ),
    search: (row) => `${formatDate(row.close_date)} ${row.late ? "late" : ""}`,
  },
];

type Props = {
  deals: Deal[];
  /** A heading, on a record page. */
  title?: string;
  /** Links a deal added here to the record whose page this is. */
  defaults?: Partial<DealInput>;
};

export function DealsTable({ deals, title, defaults }: Props) {
  const [editing, setEditing] = useState<Deal | "new" | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  // On an organization's page every row would name that organization.
  const onlyOne = Boolean(defaults?.organization_id && !defaults.contact_id);
  const columns = useMemo(
    () => (onlyOne ? COLUMNS.filter((one) => one !== ORGANIZATION) : COLUMNS),
    [onlyOne],
  );

  return (
    <>
      <DataTable
        title={title}
        noun="deal"
        plural="deals"
        rows={deals}
        columns={columns}
        rowName={(row) => row.name}
        rowClass={(row) => (row.late ? "late" : undefined)}
        onAdd={() => setEditing("new")}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      {editing && (
        <DealForm
          deal={editing === "new" ? undefined : editing}
          defaults={defaults}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          resource="deals"
          id={deleting.id}
          title={`Delete ${deleting.name}?`}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
