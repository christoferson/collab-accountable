import { FileUp } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PageHeader, Panel } from '../../components/Panel';
import { buttonClass, LoadingState } from '../../components/States';
import { problem, useImport, usePreview, type Choices, type ImportResult, type Preview } from './api';
import { PreviewCounts, PreviewNotes } from './ImportPreview';
import { StageChoices } from './StageChoices';

function count(number: number, word: string): string {
  return `${number} ${word}${number === 1 ? '' : 's'}`;
}

function summary({ added, skipped, left_out }: ImportResult): string {
  const already = skipped.organizations + skipped.contacts + skipped.deals;
  return (
    `Added ${count(added.organizations, 'organization')}, ${count(added.contacts, 'contact')} and ` +
    `${count(added.deals, 'deal')}. Skipped as already there: ${already}. Left out: ${left_out}.`
  );
}

function Problem({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="font-semibold text-danger-text">
      {problem(error)}
    </p>
  );
}

/** What the import will do, with the stages still to choose and the buttons to go on or not. */
function Confirm({ files, preview, onDone, onCancel }: ConfirmProps) {
  const [choices, setChoices] = useState<Choices>({});
  const save = useImport();
  const unchosen = preview.stages.some((found) => !(choices[found.key] ?? found.stage));
  const nothing = preview.organizations.add + preview.contacts.add + preview.deals.add === 0;

  // The Preview button goes away, so the focus moves here rather than being lost.
  const region = useRef<HTMLElement>(null);
  useEffect(() => region.current?.focus(), []);

  return (
    <section ref={region} tabIndex={-1} aria-label="Preview of the import" className="flex flex-col gap-5 outline-none">
      <PreviewCounts preview={preview} />
      <StageChoices
        stages={preview.stages}
        choices={choices}
        onChoose={(key, stage) => setChoices((current) => ({ ...current, [key]: stage }))}
      />
      <PreviewNotes preview={preview} />
      {nothing && <p>Everything in these files is already in Accountable or left out.</p>}
      <Problem error={save.error} />
      {save.isPending && <LoadingState label="Importing" />}
      <div className="flex gap-3">
        <button
          type="button"
          className={buttonClass('primary')}
          disabled={nothing || unchosen || save.isPending}
          onClick={() => save.mutate({ files, choices }, { onSuccess: onDone })}
        >
          Import
        </button>
        <button type="button" className={buttonClass('secondary')} disabled={save.isPending} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}

interface ConfirmProps {
  files: File[];
  preview: Preview;
  onDone: (result: ImportResult) => void;
  onCancel: () => void;
}

export function ImportPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  // Draws the file box afresh, which empties it.
  const [round, setRound] = useState(0);
  const preview = usePreview();

  function choose(chosen: File[]) {
    setFiles(chosen);
    setResult(null);
    preview.reset();
  }

  function startOver() {
    choose([]);
    setRound((current) => current + 1);
  }

  function show(event: FormEvent) {
    event.preventDefault();
    preview.mutate(files);
  }

  function done(imported: ImportResult) {
    startOver();
    setResult(imported);
  }

  return (
    <>
      <PageHeader title="Import from HubSpot" subtitle="Bring in companies, contacts and deals" />
      <div className="flex flex-col gap-5">
        <Panel>
          <p className="mb-4 max-w-2xl text-ink-2">
            In HubSpot, export your companies, contacts and deals, with each record&apos;s associated company. Choose
            the Excel workbook or up to three CSV files. Nothing is saved until you press Import.
          </p>
          <form key={round} onSubmit={show} className="flex flex-wrap items-center gap-4">
            {/* The browser's own file control looks like plain text and speaks the computer's language. */}
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-control bg-page px-4 font-semibold hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cerulean">
              <FileUp className="size-4" aria-hidden />
              Choose files
              <input
                type="file"
                multiple
                accept=".xlsx,.csv"
                aria-label="HubSpot export files"
                className="sr-only"
                onChange={(event) => choose([...(event.target.files ?? [])])}
              />
            </label>
            <span className="min-w-0 wrap-anywhere text-ink-2">
              {files.length ? files.map((file) => file.name).join(', ') : 'No files chosen'}
            </span>
            {!preview.data && (
              <button type="submit" className={buttonClass('primary')} disabled={!files.length || preview.isPending}>
                Preview
              </button>
            )}
          </form>
        </Panel>
        {preview.isPending && <LoadingState label="Reading the files" />}
        <Problem error={preview.error} />
        {result && (
          <Panel>
            <p role="status" className="font-semibold">
              {summary(result)}
            </p>
          </Panel>
        )}
        {preview.data && <Confirm files={files} preview={preview.data} onDone={done} onCancel={startOver} />}
      </div>
    </>
  );
}
