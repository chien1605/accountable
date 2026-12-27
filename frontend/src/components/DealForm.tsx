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

export function DealForm({ deal, defaults, onClose }: Props) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const now = today();
  const startStage: Stage = deal?.stage ?? defaults?.stage ?? "New";
  // What the form opens with, and returns to when the first stage is picked again.
  const [start] = useState(() => ({
    stage: startStage,
    probability: String(deal?.probability ?? USUAL_PROBABILITY[startStage]),
    closeDate: deal?.close_date ?? (isOpen(startStage) ? addDays(now, 30) : now),
  }));

  const [name, setName] = useState(deal?.name ?? "");
  const [organizationId, setOrganizationId] = useState(
    deal ? deal.organization_id : (defaults?.organization_id ?? null),
  );
  const [contactId, setContactId] = useState(
    deal ? deal.contact_id : (defaults?.contact_id ?? null),
  );
  const [value, setValue] = useState(deal ? String(deal.value) : "");
  const [stage, setStage] = useState<Stage>(start.stage);
  const [probability, setProbability] = useState(start.probability);
  const [closeDate, setCloseDate] = useState(start.closeDate);
  // Whether the date shown is one that picking Won or Lost put there.
  const [dateFromStage, setDateFromStage] = useState(!deal && !isOpen(start.stage));
  const save = useSave<DealInput>("deals", deal?.id, onClose);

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

  const number = (text: string) => (text === "" ? null : Number(text));
  const theirs = (one: Contact) => one.organization_id === organizationId;
  const option = (one: Contact) => (
    <option key={one.id} value={one.id}>
      {one.name}
    </option>
  );
  const everyone = contacts.data ?? [];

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
          {organizationId ? (
            <>
              <optgroup label="At this organization">{everyone.filter(theirs).map(option)}</optgroup>
              <optgroup label="Others">{everyone.filter((one) => !theirs(one)).map(option)}</optgroup>
            </>
          ) : (
            everyone.map(option)
          )}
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
            onChange={(event) => {
              setCloseDate(event.target.value);
              setDateFromStage(false);
            }}
          />
        </Field>
      </div>
    </FormDialog>
  );
}
