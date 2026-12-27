import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { Contact, ContactInput, Status } from "../api/types";
import { Avatar } from "./Avatar";
import { ConfirmDelete } from "./ConfirmDelete";
import { ContactForm } from "./ContactForm";
import { DataTable, type Column } from "./DataTable";
import { STATUS_NAMES, StatusChip } from "./Tags";

const ORGANIZATION: Column<Contact> = {
  header: "Organization",
  value: (row) => row.organization_name ?? "",
  cell: (row) =>
    row.organization_id && (
      <Link className="link" to={`/organizations/${row.organization_id}`}>
        {row.organization_name}
      </Link>
    ),
};

/** A long address breaks after the @ and not in the middle of a word. */
function Email({ address }: { address: string }) {
  const at = address.indexOf("@") + 1;
  // A freakishly long one breaks anywhere, or it would push the table off the page.
  if (!at || address.length > 60) return <span className="anywhere">{address}</span>;
  return (
    <span className="email">
      <span>{address.slice(0, at)}</span>
      <wbr />
      <span>{address.slice(at)}</span>
    </span>
  );
}

const COLUMNS: Column<Contact>[] = [
  {
    header: "Name",
    value: (row) => row.name,
    cell: (row) => (
      <Link className="name" to={`/contacts/${row.id}`}>
        <Avatar name={row.name} />
        {row.name}
      </Link>
    ),
  },
  ORGANIZATION,
  { header: "Job title", value: (row) => row.job_title },
  { header: "Email", value: (row) => row.email, cell: (row) => <Email address={row.email} /> },
  {
    header: "Status",
    value: (row) => Object.keys(STATUS_NAMES).indexOf(row.status),
    cell: (row) => <StatusChip status={row.status} />,
    search: (row) => STATUS_NAMES[row.status],
    ranked: true,
  },
];

type Props = {
  contacts: Contact[];
  /** A heading, on a record page. */
  title?: string;
  /** Links a contact added here to the record whose page this is. */
  defaults?: Partial<ContactInput>;
};

export function ContactsTable({ contacts, title, defaults }: Props) {
  const [status, setStatus] = useState<Status | "all">("all");
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const rows = useMemo(
    () => (status === "all" ? contacts : contacts.filter((one) => one.status === status)),
    [contacts, status],
  );
  // On an organization's page every row would name that organization.
  const columns = useMemo(
    () => (defaults?.organization_id ? COLUMNS.filter((one) => one !== ORGANIZATION) : COLUMNS),
    [defaults?.organization_id],
  );

  return (
    <>
      <DataTable
        title={title}
        noun="contact"
        plural="contacts"
        rows={rows}
        columns={columns}
        rowName={(row) => row.name}
        onAdd={() => setEditing("new")}
        onEdit={setEditing}
        onDelete={setDeleting}
        filtered={status !== "all"}
        filters={
          <div className="segments" role="group" aria-label="Filter by status">
            {(["all", "lead", "qualified", "customer"] as const).map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={status === one}
                onClick={() => setStatus(one)}
              >
                {one === "all" ? "All" : STATUS_NAMES[one]}
              </button>
            ))}
          </div>
        }
      />
      {editing && (
        <ContactForm
          contact={editing === "new" ? undefined : editing}
          defaults={defaults}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          resource="contacts"
          id={deleting.id}
          title={`Delete ${deleting.name}?`}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
