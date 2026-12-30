import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockApi } from '../test/mockApi';
import { contactDetail, contactRow, dealDetail, openApp, organizationRow } from '../test/recordFixtures';
import { user } from '../test/user';

// A record's own page loads neither list, so both are still on their way when the dialog opens.
const lists = {
  'GET /organizations': [organizationRow(1, 'Acme'), organizationRow(2, 'Globex')],
  'GET /contacts': [contactRow(5, 'Ada')],
  'GET /activities?contact_id=5': [],
  'GET /activities?deal_id=9': [],
};

async function openEdit(address: string, api: Record<string, unknown>) {
  const calls = mockApi({ ...lists, ...api });
  openApp(address);
  const person = user();
  await person.click(await screen.findByRole('button', { name: 'Edit' }));
  return { calls, person, dialog: within(screen.getByRole('dialog')) };
}

/** The text a person reads in a closed dropdown. */
const shown = (select: HTMLElement) => (select as HTMLSelectElement).selectedOptions[0]?.textContent;

describe('an edit dialog opened before its lists have loaded', () => {
  it("shows a deal's organization and main contact", async () => {
    const { dialog } = await openEdit('/deals/9', { 'GET /deals/9': dealDetail({ contact_id: 5 }) });

    await waitFor(() => expect(shown(dialog.getByLabelText('Organization'))).toBe('Acme'));
    await waitFor(() => expect(shown(dialog.getByLabelText('Main contact'))).toBe('Ada'));
  });

  it("shows a contact's organization", async () => {
    const { dialog } = await openEdit('/contacts/5', { 'GET /contacts/5': contactDetail() });

    await waitFor(() => expect(shown(dialog.getByLabelText('Organization'))).toBe('Acme'));
  });

  it('saves the organization and main contact as they were when nothing is changed', async () => {
    const { calls, person, dialog } = await openEdit('/deals/9', {
      'GET /deals/9': dealDetail({ contact_id: 5 }),
      'PATCH /deals/9': dealDetail(),
    });
    await waitFor(() => expect(dialog.getAllByRole('option', { name: /Acme|Ada/ })).toHaveLength(2));

    await person.click(dialog.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({
        organization_id: 1,
        contact_id: 5,
      }),
    );
  });
});
