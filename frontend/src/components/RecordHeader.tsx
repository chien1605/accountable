import { ChevronLeft, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

type Props = {
  back: { to: string; label: string };
  title: string;
  onEdit: () => void;
  onDelete: () => void;
  children?: ReactNode;
};

/** The top of a record's own page. */
export function RecordHeader({ back, title, onEdit, onDelete, children }: Props) {
  return (
    <header className="page-head">
      <div>
        <Link className="back" to={back.to}>
          <ChevronLeft size={15} aria-hidden="true" />
          {back.label}
        </Link>
        <h1>{title}</h1>
      </div>
      {children}
      <div className="push buttons">
        <button type="button" className="button raised" onClick={onEdit}>
          <Pencil size={15} aria-hidden="true" />
          Edit
        </button>
        <button type="button" className="button danger" onClick={onDelete}>
          <Trash2 size={15} aria-hidden="true" />
          Delete
        </button>
      </div>
    </header>
  );
}
