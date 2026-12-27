import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useContact } from "../api/queries";
import type { ContactDetail as Loadable } from "../api/types";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { ContactForm } from "../components/ContactForm";
import { DealsTable } from "../components/DealsTable";
import { Loaded } from "../components/PageState";
import { RecordHeader } from "../components/RecordHeader";
import { StatusChip } from "../components/Tags";
import { Timeline } from "../components/Timeline";

function Page({ contact }: { contact: Loadable }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <RecordHeader
        back={{ to: "/contacts", label: "Contacts" }}
        title={contact.name}
        onEdit={() => setEditing(true)}
        onDelete={() => setDeleting(true)}
      >
        <StatusChip status={contact.status} />
      </RecordHeader>
      <dl className="panel details">
        <div>
          <dt>Organization</dt>
          <dd>
            {contact.organization_id ? (
              <Link className="link" to={`/organizations/${contact.organization_id}`}>
                {contact.organization_name}
              </Link>
            ) : (
              "None"
            )}
          </dd>
        </div>
        <div>
          <dt>Job title</dt>
          <dd>{contact.job_title || "Not set"}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{contact.email || "Not set"}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>{contact.phone || "Not set"}</dd>
        </div>
      </dl>
      <DealsTable
        title="Deals"
        deals={contact.deals}
        defaults={{ contact_id: contact.id, organization_id: contact.organization_id }}
      />
      <Timeline resource="contacts" id={contact.id} />
      {editing && <ContactForm contact={contact} onClose={() => setEditing(false)} />}
      {deleting && (
        <ConfirmDelete
          resource="contacts"
          id={contact.id}
          title={`Delete ${contact.name}?`}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/contacts")}
        />
      )}
    </>
  );
}

export function ContactDetail() {
  const id = Number(useParams().id);
  return (
    <Loaded query={useContact(id)}>
      {(contact) => <Page key={contact.id} contact={contact} />}
    </Loaded>
  );
}
