import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { EmptyState } from './States';

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** The text the search box looks in for this column, when it differs from the cell's value. */
    searchText?: (row: TData) => string;
    /** Right-align numbers and money. */
    align?: 'right';
  }
}

/** Text sorts without regard to case ("alice" before "Bob"), numbers by size, and empty values last. */
function compareValues(a: unknown, b: unknown): number {
  if (a === null || a === undefined || a === '') return b === null || b === undefined || b === '' ? 0 : 1;
  if (b === null || b === undefined || b === '') return -1;
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
  }
  return a < b ? -1 : a > b ? 1 : 0;
}

interface DataTableProps<T> {
  columns: ColumnDef<T, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  data: T[];
  /** Name for the search box, e.g. "Search deals". */
  searchLabel: string;
  /** Shown instead of the table when there are no rows at all. */
  emptyMessage: string;
  emptyAction?: ReactNode;
  /** Extra controls beside the search box, such as the status filter. */
  toolbar?: ReactNode;
  getRowId?: (row: T) => string;
}

/** A sortable table with a search box that filters as you type, across every column. */
export function DataTable<T>({
  columns,
  data,
  searchLabel,
  emptyMessage,
  emptyAction,
  toolbar,
  getRowId,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState('');

  const table = useReactTable({
    data,
    columns,
    getRowId,
    defaultColumn: { sortingFn: (a, b, columnId) => compareValues(a.getValue(columnId), b.getValue(columnId)) },
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableSortingRemoval: false,
    sortDescFirst: false,
    globalFilterFn: (row, _columnId, query: string) => {
      const needle = query.trim().toLowerCase();
      if (!needle) return true;
      return row.getAllCells().some((cell) => {
        const column = cell.column;
        if (column.columnDef.enableGlobalFilter === false) return false;
        const text = column.columnDef.meta?.searchText?.(row.original) ?? cell.getValue();
        return text !== null && text !== undefined && String(text).toLowerCase().includes(needle);
      });
    },
  });

  if (data.length === 0 && !toolbar) return <EmptyState message={emptyMessage} action={emptyAction} />;
  const rows = table.getRowModel().rows;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative block w-full max-w-sm">
          <span className="sr-only">{searchLabel}</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={searchLabel}
            className="h-10 w-full rounded-control bg-page pr-3 pl-9 outline-offset-2 focus-visible:outline-2 focus-visible:outline-cerulean"
          />
        </label>
        {toolbar}
      </div>
      {data.length === 0 ? (
        <EmptyState message={emptyMessage} action={emptyAction} />
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1 text-left">
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    const right = header.column.columnDef.meta?.align === 'right';
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                        className={`px-3 py-2 text-sm font-semibold whitespace-nowrap text-ink-2 ${right ? 'text-right' : ''}`}
                      >
                        {header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className={`inline-flex items-center gap-1.5 rounded-md hover:text-midnight focus-visible:outline-2 focus-visible:outline-cerulean ${right ? 'flex-row-reverse' : ''}`}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sorted === 'asc' ? (
                              <ArrowUp className="size-4 text-midnight" aria-hidden />
                            ) : sorted === 'desc' ? (
                              <ArrowDown className="size-4 text-midnight" aria-hidden />
                            ) : (
                              <ArrowUpDown className="size-4 opacity-40" aria-hidden />
                            )}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="group">
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={`px-3 py-3 group-hover:bg-page first:rounded-l-control last:rounded-r-control ${
                        cell.column.columnDef.meta?.align === 'right' ? 'text-right' : ''
                      }`}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="px-3 py-8 text-center text-ink-2">Nothing matches "{search}".</p>}
        </div>
      )}
    </div>
  );
}
