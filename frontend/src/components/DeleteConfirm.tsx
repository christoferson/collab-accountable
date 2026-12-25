import * as Dialog from '@radix-ui/react-dialog';
import { buttonClass } from './States';

interface DeleteConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "organization", "contact" or "deal". It names the button: "Delete organization". */
  kind: string;
  /** The record's name. */
  name: string;
  /** What else goes with it, e.g. "This also deletes 3 contacts, 4 deals and 12 activities." */
  consequences: string;
  onConfirm: () => void;
  deleting?: boolean;
  /** True while the page is still working out what else goes, so the button can't be pressed early. */
  confirmDisabled?: boolean;
  error?: string;
}

/** Nothing is deleted until the person confirms here. */
export function DeleteConfirm({
  open,
  onOpenChange,
  kind,
  name,
  consequences,
  onConfirm,
  deleting,
  confirmDisabled,
  error,
}: DeleteConfirmProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-backdrop/40" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 w-[min(480px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-panel bg-panel p-6 shadow-[0_20px_60px_rgb(7_59_76/0.3)]"
          aria-describedby="delete-consequences"
        >
          <Dialog.Title className="text-xl font-bold">Delete {kind}?</Dialog.Title>
          <p className="mt-3">
            <strong>{name}</strong> will be deleted.
          </p>
          <p id="delete-consequences" className="mt-1 text-ink-2">
            {consequences}
          </p>
          {error && (
            <p role="alert" className="mt-3 font-semibold text-danger-text">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close className={buttonClass('secondary')}>Cancel</Dialog.Close>
            <button
              type="button"
              onClick={onConfirm}
              disabled={deleting || confirmDisabled}
              className={buttonClass('danger')}
            >
              {deleting ? 'Deleting' : `Delete ${kind}`}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
