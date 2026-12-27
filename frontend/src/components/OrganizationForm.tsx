import { useState, type ChangeEvent } from "react";
import { useSave } from "../api/queries";
import type { Organization, OrganizationInput } from "../api/types";
import { Field, FormDialog } from "./FormDialog";

export function OrganizationForm({
  organization,
  onClose,
}: {
  organization?: Organization;
  onClose: () => void;
}) {
  const [values, setValues] = useState<OrganizationInput>({
    name: organization?.name ?? "",
    website: organization?.website ?? "",
    industry: organization?.industry ?? "",
    notes: organization?.notes ?? "",
  });
  const save = useSave<OrganizationInput>("organizations", organization?.id, onClose);
  const set =
    (key: keyof OrganizationInput) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues({ ...values, [key]: event.target.value });

  return (
    <FormDialog
      title={organization ? "Edit organization" : "Add organization"}
      onClose={onClose}
      onSubmit={() => save.mutate(values)}
      error={save.error}
      busy={save.isPending}
    >
      <Field label="Name">
        <input required value={values.name} onChange={set("name")} />
      </Field>
      <Field label="Industry">
        <input value={values.industry} onChange={set("industry")} />
      </Field>
      <Field label="Website">
        <input value={values.website} onChange={set("website")} />
      </Field>
      <Field label="Notes">
        <textarea rows={3} value={values.notes} onChange={set("notes")} />
      </Field>
    </FormDialog>
  );
}
