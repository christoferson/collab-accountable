import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { openApp } from '../../test/recordFixtures';
import { user } from '../../test/user';

afterEach(() => {
  vi.unstubAllGlobals();
});

const preview = (extra = {}) => ({
  organizations: { add: 2, skip: 1 },
  contacts: { add: 3, skip: 0 },
  deals: { add: 1, skip: 0 },
  stages: [{ key: 'handshake', name: 'Handshake', deals: 1, stage: null }],
  left_out: [{ type: 'deals', source: 'Deals', row: 4, name: 'Euro deal', reason: 'Its currency is EUR.' }],
  without_contact: [],
  ...extra,
});

const nothingToAdd = preview({
  organizations: { add: 0, skip: 3 },
  contacts: { add: 0, skip: 3 },
  deals: { add: 0, skip: 1 },
  stages: [],
  left_out: [],
});

const result = {
  added: { organizations: 2, contacts: 3, deals: 1 },
  skipped: { organizations: 1, contacts: 0, deals: 0 },
  left_out: 1,
};

async function chooseAndPreview(api: Record<string, unknown>) {
  const calls = mockApi(api);
  openApp('/import');
  const person = user();
  const input = await screen.findByLabelText('HubSpot export files');
  await person.upload(input, new File(['Company name\nAcme'], 'companies.csv', { type: 'text/csv' }));
  await person.click(screen.getByRole('button', { name: 'Preview' }));
  return { calls, person };
}

const importButton = () => screen.findByRole('button', { name: 'Import' });

describe('import', () => {
  it('has its own button for choosing files, and lists the ones chosen', async () => {
    await chooseAndPreview({ 'POST /import/preview': preview() });

    expect(screen.getByText('Choose files')).toBeVisible();
    expect(screen.getByText('companies.csv')).toBeInTheDocument();
  });

  it('shows what would be added and each row left out', async () => {
    await chooseAndPreview({ 'POST /import/preview': preview() });

    const tile = async (label: string) => (await screen.findByText(label, { selector: 'p' })).parentElement;
    expect(await tile('Organizations')).toHaveTextContent('2 to add1 already there');
    const leftOut = screen.getByRole('table', { name: 'Rows that will be left out' });
    expect(within(leftOut).getByRole('row', { name: /Euro deal/ })).toHaveTextContent('Its currency is EUR.');
  });

  it('moves the focus to the preview, so the keyboard carries on from there', async () => {
    const { person } = await chooseAndPreview({ 'POST /import/preview': preview() });

    expect(await screen.findByRole('region', { name: 'Preview of the import' })).toHaveFocus();
    await person.tab();

    expect(screen.getByRole('combobox', { name: 'Stage for Handshake' })).toHaveFocus();
  });

  it('keeps Import off until every stage is chosen, then sends the choice and shows the result', async () => {
    const { calls, person } = await chooseAndPreview({ 'POST /import/preview': preview(), 'POST /import': result });

    const button = await importButton();
    expect(button).toBeDisabled();
    await person.selectOptions(screen.getByRole('combobox', { name: 'Stage for Handshake' }), 'won');
    await person.click(button);

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Added 2 organizations, 3 contacts and 1 deal. Skipped as already there: 1. Left out: 1.',
    );
    const sent = calls.find((call) => call.path === '/import')?.body as FormData;
    expect(sent.get('stages')).toBe('{"handshake":"won"}');
    expect((sent.get('files') as File).name).toBe('companies.csv');
  });

  it('cannot be pressed twice while it saves', async () => {
    const { person } = await chooseAndPreview({
      'POST /import/preview': preview({ stages: [] }),
      // Never answers, so the import is still running.
      'POST /import': () => new Promise(() => {}),
    });

    const button = await importButton();
    await person.click(button);

    expect(button).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Importing');
  });

  it('keeps Import off when there is nothing to add', async () => {
    await chooseAndPreview({ 'POST /import/preview': nothingToAdd });

    expect(await importButton()).toBeDisabled();
    expect(screen.getByText('Everything in these files is already in Accountable or left out.')).toBeInTheDocument();
  });

  it('shows why a file was refused and keeps the file chosen', async () => {
    const refusal = { status: 422, body: { errors: { files: 'companies.csv can\u2019t be read.' } } };
    await chooseAndPreview({ 'POST /import/preview': refusal });

    expect(await screen.findByRole('alert')).toHaveTextContent('companies.csv can\u2019t be read.');
    expect((screen.getByLabelText('HubSpot export files') as HTMLInputElement).files).toHaveLength(1);
  });

  it('forgets the preview on Cancel, having saved nothing', async () => {
    const { calls, person } = await chooseAndPreview({ 'POST /import/preview': preview() });

    await person.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    expect(calls.map((call) => call.path)).not.toContain('/import');
  });
});
