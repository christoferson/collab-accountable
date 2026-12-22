import { PageHeader, Panel } from './Panel';
import { EmptyState } from './States';

/** Stands in for a screen that a later phase builds, so every route already opens inside the shell. */
export function ComingSoon({ title, detail }: { title: string; detail: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Panel>
        <EmptyState message={detail} />
      </Panel>
    </>
  );
}
