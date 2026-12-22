import { StageChip } from '../../components/Chips';
import { STAGE_STYLE } from '../../utils/stageStyle';
import { formatMoney } from '../../utils/money';
import type { Dashboard } from './api';

/** The value of deals at each stage or later, as centered bars. A bar's width is its share of the first stage's value. */
export function Funnel({ steps }: { steps: Dashboard['funnel'] }) {
  const biggest = Math.max(...steps.map((step) => step.value), 1);
  return (
    <ol className="flex flex-col gap-3.5" aria-label="Pipeline funnel">
      {steps.map((step) => {
        const style = STAGE_STYLE[step.stage];
        const width = step.value === 0 ? 0 : Math.max((step.value / biggest) * 100, 6);
        return (
          <li key={step.stage} className="grid grid-cols-[110px_1fr_150px] items-center gap-3.5">
            <span className="justify-self-start">
              <StageChip stage={step.stage} />
            </span>
            <span className="flex justify-center">
              <span className={`h-[60px] rounded-card ${style.bg}`} style={{ width: `${width}%` }} aria-hidden />
            </span>
            <span className="text-right font-mono font-semibold whitespace-nowrap">{formatMoney(step.value)}</span>
          </li>
        );
      })}
    </ol>
  );
}
