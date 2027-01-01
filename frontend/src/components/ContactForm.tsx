import { useState, type ChangeEvent } from "react";
import { useOrganizations, useSave } from "../api/queries";
import type { Contact, ContactInput, Status } from "../api/types";
import { Field, FormDialog } from "./FormDialog";
import { STATUS_NAMES } from "./Tags";

type Props = {
  contact?: Contact;
  /** Filled in when adding from a record page. */
  defaults?: Partial<ContactInput>;
  onClose: () => void;
};

const BLANK: ContactInput = {
  name: "",
  status: "lead",
  email: "",
  phone: "",
  job_title: "",
  organization_id: null,
};

function startingValues(contact?: Contact, defaults?: Partial<ContactInput>): ContactInput {
  if (!contact) return { ...BLANK, organization_id: defaults?.organization_id ?? null };
  const { name, status, email, phone, job_title, organization_id } = contact;
  return { name, status, email, phone, job_title, organization_id };
}

export function ContactForm({ contact, defaults, onClose }: Props) {
  const organizations = useOrganizations();
  const [values, setValues] = useState(() => startingValues(contact, defaults));
  const save = useSave<ContactInput>("contacts", contact?.id, onClose);
  const set = (key: "name" | "email" | "phone" | "job_title") => (event: ChangeEvent<HTMLInputElement>) =>
    setValues({ ...values, [key]: event.target.value });

  return (
    <FormDialog
      title={contact ? "Edit contact" : "Add contact"}
      onClose={onClose}
      onSubmit={() => save.mutate(values)}
      error={save.error ?? organizations.error}
      busy={save.isPending}
    >
      <Field label="Name">
        <input required value={values.name} onChange={set("name")} />
      </Field>
      <div className="field-row">
        <Field label="Status">
          <select
            value={values.status}
            onChange={(event) => setValues({ ...values, status: event.target.value as Status })}
          >
            {Object.entries(STATUS_NAMES).map(([status, name]) => (
              <option key={status} value={status}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Job title">
          <input value={values.job_title} onChange={set("job_title")} />
        </Field>
      </div>
      <Field label="Organization">
        <select
          value={values.organization_id ?? ""}
          onChange={(event) => setValues({ ...values, organization_id: Number(event.target.value) || null })}
        >
          <option value="">None</option>
          {organizations.data?.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="field-row">
        <Field label="Email">
          <input type="email" value={values.email} onChange={set("email")} />
        </Field>
        <Field label="Phone">
          <input value={values.phone} onChange={set("phone")} />
        </Field>
      </div>
    </FormDialog>
  );
}
