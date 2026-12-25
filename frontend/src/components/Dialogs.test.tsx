import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DeleteConfirm } from './DeleteConfirm';
import { Field, inputClass, RecordDialog } from './RecordDialog';

describe('DeleteConfirm', () => {
  function setup(extra = {}) {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <DeleteConfirm
        open
        onOpenChange={onOpenChange}
        kind="organization"
        name="Northwind"
        consequences="This also deletes 3 contacts, 4 deals and 12 activities."
        onConfirm={onConfirm}
        {...extra}
      />,
    );
    return { onConfirm, onOpenChange };
  }

  it('names the record and says what else is deleted, and deletes nothing yet', () => {
    const { onConfirm } = setup();

    expect(screen.getByRole('dialog', { name: 'Delete organization?' })).toBeInTheDocument();
    expect(screen.getByText('Northwind')).toBeInTheDocument();
    expect(screen.getByText('This also deletes 3 contacts, 4 deals and 12 activities.')).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('deletes only when the named button is clicked', async () => {
    const { onConfirm } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Delete organization' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('cancels without deleting', async () => {
    const { onConfirm, onOpenChange } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes with the Escape key without deleting', async () => {
    const { onConfirm, onOpenChange } = setup();

    await userEvent.keyboard('{Escape}');

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows an error from the server', () => {
    setup({ error: 'Could not reach the server.' });

    expect(screen.getByRole('alert')).toHaveTextContent('Could not reach the server.');
  });
});

describe('RecordDialog', () => {
  function setup(extra = {}) {
    const onSubmit = vi.fn();
    render(
      <RecordDialog
        open
        onOpenChange={() => {}}
        title="New organization"
        submitLabel="Save"
        onSubmit={onSubmit}
        {...extra}
      >
        <Field
          label="Name"
          htmlFor="name"
          error={extra && 'fieldError' in extra ? String(extra.fieldError) : undefined}
        >
          <input id="name" className={inputClass} />
        </Field>
      </RecordDialog>,
    );
    return { onSubmit };
  }

  it('shows the title and submits the form', async () => {
    const { onSubmit } = setup();

    expect(screen.getByRole('dialog', { name: 'New organization' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('shows a field message next to its field', () => {
    setup({ fieldError: 'Enter a name.' });

    expect(screen.getByText('Enter a name.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('shows a message about the whole form, and disables saving while it saves', () => {
    setup({ error: 'Could not reach the server.', submitting: true });

    expect(screen.getByRole('alert')).toHaveTextContent('Could not reach the server.');
    expect(screen.getByRole('button', { name: 'Saving' })).toBeDisabled();
  });

  it('can be cancelled', async () => {
    const onOpenChange = vi.fn();
    render(
      <RecordDialog open onOpenChange={onOpenChange} title="Edit" submitLabel="Save" onSubmit={() => {}}>
        <p>form</p>
      </RecordDialog>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
