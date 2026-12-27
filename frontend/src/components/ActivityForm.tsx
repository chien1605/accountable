import { useState } from "react";
import { activityInput, useSave } from "../api/queries";
import type { Activity, ActivityInput, ActivityType } from "../api/types";
import { nowLocal } from "../lib/format";
import { Field, FormDialog } from "./FormDialog";

export const ACTIVITY_NAMES: Record<ActivityType, string> = {
  note: "Note",
  call: "Call",
  email: "Email",
};

type Props = {
  activity?: Activity;
  /** The record whose page a new activity is logged from. */
  link?: { contact_id: number } | { deal_id: number };
  onClose: () => void;
};

export function ActivityForm({ activity, link, onClose }: Props) {
  // happened_at keeps its seconds unless the time is changed. The input shows minutes.
  const [values, setValues] = useState<ActivityInput>(() =>
    activity
      ? activityInput(activity)
      : {
          type: "note",
          contact_id: null,
          deal_id: null,
          description: "",
          happened_at: nowLocal(),
          follow_up_date: null,
          done: false,
          ...link,
        },
  );
  const save = useSave<ActivityInput>("activities", activity?.id, onClose);

  return (
    <FormDialog
      title={activity ? "Edit activity" : "Log activity"}
      onClose={onClose}
      onSubmit={() => save.mutate(values)}
      error={save.error}
      busy={save.isPending}
    >
      <div className="field-row">
        <Field label="Type">
          <select
            value={values.type}
            onChange={(event) =>
              setValues({ ...values, type: event.target.value as ActivityType })
            }
          >
            {Object.entries(ACTIVITY_NAMES).map(([type, name]) => (
              <option key={type} value={type}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="When">
          <input
            type="datetime-local"
            required
            value={values.happened_at.slice(0, 16)}
            onChange={(event) => setValues({ ...values, happened_at: event.target.value })}
          />
        </Field>
      </div>
      <Field label="Description">
        <textarea
          required
          rows={3}
          value={values.description}
          onChange={(event) => setValues({ ...values, description: event.target.value })}
        />
      </Field>
      <Field label="Follow-up date (optional)">
        <input
          type="date"
          value={values.follow_up_date ?? ""}
          onChange={(event) =>
            setValues({ ...values, follow_up_date: event.target.value || null })
          }
        />
      </Field>
      {values.follow_up_date && (
        <label className="check">
          <input
            type="checkbox"
            checked={values.done}
            onChange={(event) => setValues({ ...values, done: event.target.checked })}
          />
          Follow-up done
        </label>
      )}
    </FormDialog>
  );
}
