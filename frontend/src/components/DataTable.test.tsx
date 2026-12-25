import type { ColumnDef } from '@tanstack/react-table';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DataTable } from './DataTable';

interface Row {
  id: number;
  name: string;
  city: string;
  value: number;
}

const rows: Row[] = [
  { id: 1, name: 'Charlie', city: 'Leeds', value: 300 },
  { id: 2, name: 'alice', city: 'York', value: 1000 },
  { id: 3, name: 'Bob', city: 'Bath', value: 20 },
];

const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'city', header: 'City' },
  { accessorKey: 'value', header: 'Value', meta: { align: 'right', searchText: (row) => `$${row.value} USD` } },
  {
    id: 'actions',
    header: 'Actions',
    enableSorting: false,
    enableGlobalFilter: false,
    cell: () => <button>Edit</button>,
  },
];

function names(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent ?? '');
}

function renderTable(data = rows) {
  return render(
    <DataTable
      columns={columns}
      data={data}
      searchLabel="Search rows"
      emptyMessage="No rows yet."
      getRowId={(r) => String(r.id)}
    />,
  );
}

describe('DataTable', () => {
  it('shows every row', () => {
    renderTable();

    expect(names()).toEqual(['Charlie', 'alice', 'Bob']);
  });

  it('filters as you type, in any column, ignoring case', async () => {
    renderTable();
    const box = screen.getByRole('searchbox', { name: 'Search rows' });

    await userEvent.type(box, 'AL');
    expect(names()).toEqual(['alice']);

    await userEvent.clear(box);
    await userEvent.type(box, 'bath');
    expect(names()).toEqual(['Bob']);
  });

  it('searches the text a column says to use', async () => {
    renderTable();

    await userEvent.type(screen.getByRole('searchbox'), '$1000 USD');

    expect(names()).toEqual(['alice']);
  });

  it('does not search the actions column', async () => {
    renderTable();

    await userEvent.type(screen.getByRole('searchbox'), 'edit');

    expect(screen.getByText(/Nothing matches "edit"/)).toBeInTheDocument();
  });

  it('says so when the search matches nothing, and recovers when it is cleared', async () => {
    renderTable();
    const box = screen.getByRole('searchbox');

    await userEvent.type(box, 'zzz');
    expect(screen.getByText('Nothing matches "zzz".')).toBeInTheDocument();

    await userEvent.clear(box);
    expect(names()).toHaveLength(3);
  });

  it('sorts when a heading is clicked, then reverses on the next click, and shows an arrow', async () => {
    renderTable();
    const heading = screen.getByRole('columnheader', { name: /Name/ });

    await userEvent.click(within(heading).getByRole('button'));
    expect(names()).toEqual(['alice', 'Bob', 'Charlie']);
    expect(heading).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(within(heading).getByRole('button'));
    expect(names()).toEqual(['Charlie', 'Bob', 'alice']);
    expect(heading).toHaveAttribute('aria-sort', 'descending');
  });

  it('sorts numbers by size, not as text', async () => {
    renderTable();

    await userEvent.click(within(screen.getByRole('columnheader', { name: /Value/ })).getByRole('button'));

    expect(names()).toEqual(['Bob', 'Charlie', 'alice']);
  });

  it('only marks the sorted column', async () => {
    renderTable();

    await userEvent.click(within(screen.getByRole('columnheader', { name: /City/ })).getByRole('button'));

    expect(screen.getByRole('columnheader', { name: /City/ })).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getByRole('columnheader', { name: /Name/ })).not.toHaveAttribute('aria-sort');
  });

  it('does not offer sorting on a column that opts out', () => {
    renderTable();

    expect(within(screen.getByRole('columnheader', { name: 'Actions' })).queryByRole('button')).toBeNull();
  });

  it('shows the empty message instead of a table when there are no rows', () => {
    renderTable([]);

    expect(screen.getByText('No rows yet.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
