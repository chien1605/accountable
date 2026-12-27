import { useState } from "react";
import { Link } from "react-router";
import type { OrganizationRow } from "../api/types";
import { Avatar } from "./Avatar";
import { ConfirmDelete } from "./ConfirmDelete";
import { DataTable, type Column } from "./DataTable";
import { OrganizationForm } from "./OrganizationForm";
import { Website } from "./Website";

const COLUMNS: Column<OrganizationRow>[] = [
  {
    header: "Name",
    value: (row) => row.name,
    cell: (row) => (
      <Link className="name" to={`/organizations/${row.id}`}>
        <Avatar name={row.name} square />
        {row.name}
      </Link>
    ),
  },
  { header: "Industry", value: (row) => row.industry },
  { header: "Website", value: (row) => row.website, cell: (row) => <Website url={row.website} /> },
  { header: "Contacts", value: (row) => row.contact_count, numeric: true },
  { header: "Open deals", value: (row) => row.open_deal_count, numeric: true },
];

export function OrganizationsTable({ organizations }: { organizations: OrganizationRow[] }) {
  const [editing, setEditing] = useState<OrganizationRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null);

  return (
    <>
      <DataTable
        noun="organization"
        plural="organizations"
        rows={organizations}
        columns={COLUMNS}
        rowName={(row) => row.name}
        onAdd={() => setEditing("new")}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      {editing && (
        <OrganizationForm
          organization={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          resource="organizations"
          id={deleting.id}
          title={`Delete ${deleting.name}?`}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
