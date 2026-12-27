import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useOrganization } from "../api/queries";
import type { OrganizationDetail as Loadable } from "../api/types";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { ContactsTable } from "../components/ContactsTable";
import { DealsTable } from "../components/DealsTable";
import { OrganizationForm } from "../components/OrganizationForm";
import { Loaded } from "../components/PageState";
import { RecordHeader } from "../components/RecordHeader";
import { Website } from "../components/Website";

function Page({ organization }: { organization: Loadable }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <RecordHeader
        back={{ to: "/organizations", label: "Organizations" }}
        title={organization.name}
        onEdit={() => setEditing(true)}
        onDelete={() => setDeleting(true)}
      />
      <dl className="panel details">
        <div>
          <dt>Industry</dt>
          <dd>{organization.industry || "Not set"}</dd>
        </div>
        <div>
          <dt>Website</dt>
          <dd>{organization.website ? <Website url={organization.website} /> : "Not set"}</dd>
        </div>
        <div className="wide">
          <dt>Notes</dt>
          <dd>{organization.notes || "None"}</dd>
        </div>
      </dl>
      <ContactsTable
        title="Contacts"
        contacts={organization.contacts}
        defaults={{ organization_id: organization.id }}
      />
      <DealsTable
        title="Deals"
        deals={organization.deals}
        defaults={{ organization_id: organization.id }}
      />
      {editing && <OrganizationForm organization={organization} onClose={() => setEditing(false)} />}
      {deleting && (
        <ConfirmDelete
          resource="organizations"
          id={organization.id}
          title={`Delete ${organization.name}?`}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/organizations")}
        />
      )}
    </>
  );
}

export function OrganizationDetail() {
  const id = Number(useParams().id);
  return (
    <Loaded query={useOrganization(id)}>
      {(organization) => <Page key={organization.id} organization={organization} />}
    </Loaded>
  );
}
