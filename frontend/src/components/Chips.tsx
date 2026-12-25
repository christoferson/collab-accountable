import { stageByKey, type StageKey } from '../utils/stages';
import { STAGE_STYLE, STATUS_STYLE, type ContactStatus } from '../utils/stageStyle';

const chip =
  'inline-flex h-[26px] items-center rounded-full px-2.5 text-sm font-semibold leading-none whitespace-nowrap';

export function StageChip({ stage }: { stage: StageKey }) {
  const style = STAGE_STYLE[stage];
  return <span className={`${chip} ${style.bg} ${style.text}`}>{stageByKey(stage).name}</span>;
}

export function StatusChip({ status }: { status: ContactStatus }) {
  const style = STATUS_STYLE[status];
  return <span className={`${chip} ${style.bg} ${style.text}`}>{style.label}</span>;
}

/** Shown beside the close date of an open deal that is past it. */
export function LateChip() {
  return <span className={`${chip} bg-raspberry font-bold text-white`}>Late</span>;
}
