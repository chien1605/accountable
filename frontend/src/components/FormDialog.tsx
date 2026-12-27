import * as Dialog from "@radix-ui/react-dialog";
import { cloneElement, useId, type ReactElement, type ReactNode } from "react";

/** A labelled control. The label sits beside it, so its text is the label alone. */
export function Field({ label, children }: { label: string; children: ReactElement<{ id?: string }> }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id })}
    </div>
  );
}

type Props = {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  error?: Error | null;
  busy?: boolean;
  submitLabel?: string;
  danger?: boolean;
  children: ReactNode;
};

/** A dialog that is open for as long as it is on the page. */
export function FormDialog({
  title,
  onClose,
  onSubmit,
  error,
  busy,
  submitLabel = "Save",
  danger,
  children,
}: Props) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay">
          <Dialog.Content className="dialog" aria-describedby={undefined}>
            <Dialog.Title className="dialog-title">{title}</Dialog.Title>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                onSubmit();
              }}
            >
              {children}
              {error && (
                <p className="error" role="alert">
                  {error.message}
                </p>
              )}
              <div className="dialog-actions">
                <button type="button" className="button" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className={`button ${danger ? "danger" : "primary"}`} disabled={busy}>
                  {submitLabel}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
