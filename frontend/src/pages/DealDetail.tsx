import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useDeal } from "../api/queries";
import type { Deal } from "../api/types";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { DealForm } from "../components/DealForm";
import { Loaded } from "../components/PageState";
import { RecordHeader } from "../components/RecordHeader";
import { LateChip, StageTag } from "../components/Tags";
import { Timeline } from "../components/Timeline";
import { formatDate, money } from "../lib/format";
import { isOpen } from "../lib/stages";

function Page({ deal }: { deal: Deal }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <RecordHeader
        back={{ to: "/deals", label: "Deals" }}
        title={deal.name}
        onEdit={() => setEditing(true)}
        onDelete={() => setDeleting(true)}
      >
        <div className="headline-row">
          <StageTag stage={deal.stage} />
          {deal.late && <LateChip />}
        </div>
      </RecordHeader>
      <dl className="panel details">
        <div>
          <dt>Organization</dt>
          <dd>
            <Link className="link" to={`/organizations/${deal.organization_id}`}>
              {deal.organization_name}
            </Link>
          </dd>
        </div>
        <div>
          <dt>Main contact</dt>
          <dd>
            {deal.contact_id ? (
              <Link className="link" to={`/contacts/${deal.contact_id}`}>
                {deal.contact_name}
              </Link>
            ) : (
              "None"
            )}
          </dd>
        </div>
        <div>
          <dt>Value</dt>
          <dd className="num">{money(deal.value)}</dd>
        </div>
        <div>
          <dt>Probability</dt>
          <dd className="num">{deal.probability}%</dd>
        </div>
        <div>
          <dt>{isOpen(deal.stage) ? "Expected close" : "Closed"}</dt>
          <dd>{formatDate(deal.close_date)}</dd>
        </div>
      </dl>
      <Timeline resource="deals" id={deal.id} />
      {editing && <DealForm deal={deal} onClose={() => setEditing(false)} />}
      {deleting && (
        <ConfirmDelete
          resource="deals"
          id={deal.id}
          title={`Delete ${deal.name}?`}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/deals")}
        />
      )}
    </>
  );
}

export function DealDetail() {
  const id = Number(useParams().id);
  return <Loaded query={useDeal(id)}>{(deal) => <Page key={deal.id} deal={deal} />}</Loaded>;
}
