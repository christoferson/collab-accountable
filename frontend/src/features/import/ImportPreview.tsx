import { Building2, Handshake, Users } from 'lucide-react';
import { Panel } from '../../components/Panel';
import { StatRow, StatTile } from '../../components/StatTiles';
import type { Preview, RowNote } from './api';

const TYPES = [
  { kind: 'organizations', label: 'Organizations', icon: Building2, tone: 'bg-sea-green text-midnight' },
  { kind: 'contacts', label: 'Contacts', icon: Users, tone: 'bg-coral text-midnight' },
  { kind: 'deals', label: 'Deals', icon: Handshake, tone: 'bg-marigold text-midnight' },
] as const;

function Notes({ title, notes }: { title: string; notes: RowNote[] }) {
  if (notes.length === 0) return null;
  return (
    <Panel>
      <h2 className="mb-2 text-[17px] font-semibold">{title}</h2>
      {/* Fixed column widths, so a long file name wraps in its own column and takes none from the others. */}
      <table className="w-full table-fixed break-words">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className="text-left text-sm text-ink-2">
            <th className="w-1/4 px-3 py-2 font-medium">Where</th>
            <th className="w-1/3 px-3 py-2 font-medium">Name</th>
            <th className="px-3 py-2 font-medium">Why</th>
          </tr>
        </thead>
        <tbody>
          {notes.map((note) => (
            <tr key={`${note.type}-${note.source}-${note.row}`} className="align-top">
              <td className="px-3 py-2">
                {note.source}, row <span className="font-mono">{note.row}</span>
              </td>
              <td className="px-3 py-2">{note.name}</td>
              <td className="px-3 py-2">{note.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

/** The counts, and each row that won't come in as it is in the file. */
export function PreviewCounts({ preview }: { preview: Preview }) {
  return (
    <StatRow>
      {TYPES.map(({ kind, label, icon, tone }) => (
        <StatTile key={kind} icon={icon} tone={tone} label={label}>
          <span className="font-mono">{preview[kind].add}</span> to add
          <span className="block text-sm font-normal text-ink-2">
            <span className="font-mono">{preview[kind].skip}</span> already there
          </span>
        </StatTile>
      ))}
    </StatRow>
  );
}

export function PreviewNotes({ preview }: { preview: Preview }) {
  return (
    <>
      <Notes title="Rows that will be left out" notes={preview.left_out} />
      <Notes title="Deals that will come in without their contact" notes={preview.without_contact} />
    </>
  );
}
