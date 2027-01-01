import { useState } from "react";
import { useContacts, useOrganizations, useSave } from "../api/queries";
import type { Contact, Deal, DealInput } from "../api/types";
import { addDays, today } from "../lib/format";
import { isOpen, STAGES, USUAL_PROBABILITY, type Stage } from "../lib/stages";
import { Field, FormDialog } from "./FormDialog";

type Props = {
  deal?: Deal;
  /** Filled in when adding from a record page or a column of the board. */
  defaults?: Partial<DealInput>;
  onClose: () => void;
};

/** The stage, and the probability and close date that follow from it. */
function useDealTerms(deal: Deal | undefined, startStage: Stage) {
  const now = today();
  // What the form opens with, and returns to when the first stage is picked again.
  const [start] = useState(() => ({
    stage: startStage,
    probability: String(deal?.probability ?? USUAL_PROBABILITY[startStage]),
    closeDate: deal?.close_date ?? (isOpen(startStage) ? addDays(now, 30) : now),
  }));
  const [stage, setStage] = useState<Stage>(start.stage);
  const [probability, setProbability] = useState(start.probability);
  const [closeDate, setCloseDate] = useState(start.closeDate);
  // Whether the date shown is one that picking Won or Lost put there.
  const [dateFromStage, setDateFromStage] = useState(!deal && !isOpen(start.stage));

  function pickStage(next: Stage) {
    setStage(next);
    if (next === start.stage) {
      setProbability(start.probability);
      setCloseDate(start.closeDate);
      setDateFromStage(!deal && !isOpen(next));
      return;
    }
    setProbability(String(USUAL_PROBABILITY[next]));
    if (!isOpen(next)) {
      setCloseDate(now);
      setDateFromStage(true);
    } else if (dateFromStage) {
      setCloseDate(deal ? deal.close_date : addDays(now, 30));
      setDateFromStage(false);
    }
  }

  function pickCloseDate(date: string) {
    setCloseDate(date);
    setDateFromStage(false);
  }

  return { stage, probability, closeDate, pickStage, setProbability, pickCloseDate };
}

/** The text fields and links, as the form opens with them. */
function startingFields(deal?: Deal, defaults?: Partial<DealInput>) {
  if (deal) {
    const { name, organization_id, contact_id, value } = deal;
    return { name, organizationId: organization_id, contactId: contact_id, value: String(value) };
  }
  return {
    name: "",
    organizationId: defaults?.organization_id ?? null,
    contactId: defaults?.contact_id ?? null,
    value: "",
  };
}

/** The contacts at the deal's organization come first. */
function ContactOptions({
  contacts,
  organizationId,
}: {
  contacts: Contact[];
  organizationId: number | null;
}) {
  const option = (one: Contact) => (
    <option key={one.id} value={one.id}>
      {one.name}
    </option>
  );
  if (!organizationId) return contacts.map(option);
  const theirs = (one: Contact) => one.organization_id === organizationId;
  return (
    <>
      <optgroup label="At this organization">{contacts.filter(theirs).map(option)}</optgroup>
      <optgroup label="Others">{contacts.filter((one) => !theirs(one)).map(option)}</optgroup>
    </>
  );
}

const number = (text: string) => (text === "" ? null : Number(text));

export function DealForm({ deal, defaults, onClose }: Props) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const [start] = useState(() => startingFields(deal, defaults));
  const [name, setName] = useState(start.name);
  const [organizationId, setOrganizationId] = useState(start.organizationId);
  const [contactId, setContactId] = useState(start.contactId);
  const [value, setValue] = useState(start.value);
  const { stage, probability, closeDate, pickStage, setProbability, pickCloseDate } = useDealTerms(
    deal,
    deal?.stage ?? defaults?.stage ?? "New",
  );
  const save = useSave<DealInput>("deals", deal?.id, onClose);

  return (
    <FormDialog
      title={deal ? "Edit deal" : "Add deal"}
      onClose={onClose}
      onSubmit={() =>
        save.mutate({
          name,
          organization_id: organizationId,
          contact_id: contactId,
          stage,
          value: number(value),
          probability: number(probability),
          close_date: closeDate || null,
        })
      }
      error={save.error ?? organizations.error ?? contacts.error}
      busy={save.isPending}
    >
      <Field label="Name">
        <input required value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Organization">
        <select
          required
          value={organizationId ?? ""}
          onChange={(event) => setOrganizationId(Number(event.target.value) || null)}
        >
          <option value="">Choose one</option>
          {organizations.data?.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Main contact">
        <select
          value={contactId ?? ""}
          onChange={(event) => setContactId(Number(event.target.value) || null)}
        >
          <option value="">None</option>
          <ContactOptions contacts={contacts.data ?? []} organizationId={organizationId} />
        </select>
      </Field>
      <div className="field-row">
        <Field label="Stage">
          <select value={stage} onChange={(event) => pickStage(event.target.value as Stage)}>
            {STAGES.map((one) => (
              <option key={one}>{one}</option>
            ))}
          </select>
        </Field>
        <Field label="Value in dollars">
          <input
            type="number"
            required
            min={0}
            step={1}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </Field>
      </div>
      <div className="field-row">
        <Field label="Probability %">
          <input
            type="number"
            required
            min={0}
            max={100}
            step={1}
            value={probability}
            onChange={(event) => setProbability(event.target.value)}
          />
        </Field>
        <Field label="Close date">
          <input
            type="date"
            required
            value={closeDate}
            onChange={(event) => pickCloseDate(event.target.value)}
          />
        </Field>
      </div>
    </FormDialog>
  );
}
