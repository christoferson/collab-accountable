/** Who added a record and who last changed it, as the last two lines of a details panel. */
export function authorItems(record: { added_by: string; changed_by: string }) {
  return [
    { label: 'Added by', value: record.added_by },
    { label: 'Last changed by', value: record.changed_by },
  ];
}

export function AddedBy({ name }: { name: string }) {
  return <span>Added by {name}</span>;
}
