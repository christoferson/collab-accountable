import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, type FormEvent, type ReactNode } from 'react';
import { buttonClass } from './States';

interface RecordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "New organization" or "Edit organization". Add and edit use the same dialog. */
  title: string;
  submitLabel: string;
  onSubmit: () => void;
  submitting?: boolean;
  /** A message about the whole form, such as "Could not reach the server". Field messages go beside their fields. */
  error?: string;
  children: ReactNode;
}

const overlay = 'fixed inset-0 bg-backdrop/40';
const content =
  'fixed top-1/2 left-1/2 max-h-[90vh] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-panel bg-panel p-6 shadow-[0_20px_60px_rgb(7_59_76/0.3)]';

/**
 * A centered dialog holding a form, on a dimmed backdrop. It opens with the cursor in the field marked
 * `data-autofocus`, rather than on the Close button.
 */
export function RecordDialog({
  open,
  onOpenChange,
  title,
  submitLabel,
  onSubmit,
  submitting,
  error,
  children,
}: RecordDialogProps) {
  const formRef = useRef<HTMLFormElement>(null);
  function focusFirstField(event: Event) {
    const field = formRef.current?.querySelector<HTMLElement>('[data-autofocus]');
    if (!field) return;
    event.preventDefault();
    field.focus();
  }
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlay} />
        <Dialog.Content className={content} aria-describedby={undefined} onOpenAutoFocus={focusFirstField}>
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
            <Dialog.Close className="grid size-9 place-items-center rounded-control hover:bg-page" aria-label="Close">
              <X className="size-5" aria-hidden />
            </Dialog.Close>
          </div>
          <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {children}
            {error && (
              <p role="alert" className="font-semibold text-danger-text">
                {error}
              </p>
            )}
            <div className="mt-2 flex justify-end gap-3">
              <Dialog.Close className={buttonClass('secondary')}>Cancel</Dialog.Close>
              <button type="submit" disabled={submitting} className={buttonClass('primary')}>
                {submitting ? 'Saving' : submitLabel}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** A label, a control and the message for that field beside it. */
export function Field({
  label,
  error,
  children,
  htmlFor,
}: {
  label: string;
  error?: string;
  children: ReactNode;
  htmlFor: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="text-sm font-semibold text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  'h-10 w-full rounded-control bg-page px-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-cerulean aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-raspberry';
