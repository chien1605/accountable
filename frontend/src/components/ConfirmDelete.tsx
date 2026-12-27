import { useImpact, useRemove } from "../api/queries";
import type { Impact, Resource } from "../api/types";
import { plural } from "../lib/format";
import { FormDialog } from "./FormDialog";

const NOUNS: Record<string, [string, string]> = {
  contacts: ["contact", "contacts"],
  deals: ["deal", "deals"],
  activities: ["activity", "activities"],
};

const WITHOUT: Partial<Record<Resource, string>> = {
  organizations: "with no organization",
  contacts: "with no main contact",
};

function describe(resource: Resource, { deleted, kept }: Impact): string[] {
  const counted = (counts: Record<string, number>) =>
    Object.entries(counts).filter(([, count]) => count > 0);
  const gone = counted(deleted).map(([noun, count]) => plural(count, ...NOUNS[noun]));
  const lines = gone.length ? [`This also deletes ${gone.join(" and ")}.`] : [];
  for (const [noun, count] of counted(kept)) {
    const verb = count === 1 ? "stays" : "stay";
    lines.push(`${plural(count, ...NOUNS[noun])} ${verb}, ${WITHOUT[resource]}.`);
  }
  return lines.length ? lines : ["Nothing else is deleted."];
}

type Props = {
  resource: Resource;
  id: number;
  title: string;
  onClose: () => void;
  onDeleted?: () => void;
};

/** Asks before deleting, and says what happens to the linked records. */
export function ConfirmDelete({ resource, id, title, onClose, onDeleted }: Props) {
  const impact = useImpact(resource, id);
  const remove = useRemove(resource, id, () => {
    onClose();
    onDeleted?.();
  });
  const single = resource === "activities";
  const lines = single
    ? ["Only this activity is deleted."]
    : impact.data
      ? describe(resource, impact.data)
      : ["Counting what is linked to it"];

  return (
    <FormDialog
      title={title}
      onClose={onClose}
      onSubmit={() => remove.mutate()}
      error={remove.error ?? impact.error}
      busy={remove.isPending || (!single && !impact.data)}
      submitLabel="Delete"
      danger
    >
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </FormDialog>
  );
}
