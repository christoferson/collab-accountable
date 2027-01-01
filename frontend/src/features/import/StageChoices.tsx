import { Panel } from '../../components/Panel';
import { inputClass } from '../../components/RecordDialog';
import { STAGES, type StageKey } from '../../utils/stages';
import type { Choices, Preview } from './api';

interface Props {
  stages: Preview['stages'];
  choices: Choices;
  onChoose: (key: string, stage: StageKey) => void;
}

/** Each stage name found in the file beside the stage it will become. */
export function StageChoices({ stages, choices, onChoose }: Props) {
  if (stages.length === 0) return null;
  return (
    <Panel>
      <h2 className="text-[17px] font-semibold">Stages</h2>
      <p className="mt-0.5 mb-3 text-sm text-ink-2">What each stage in your file becomes in Accountable</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
        {stages.map((found) => (
          // The select sits at the bottom, so those in a row line up when one name wraps.
          <li key={found.key} className="flex min-w-0 flex-col justify-between">
            <p className="mb-1.5 break-words">
              <span className="font-medium">{found.name}</span>
              <span className="ml-2 text-sm text-ink-2">
                <span className="font-mono">{found.deals}</span> {found.deals === 1 ? 'deal' : 'deals'}
              </span>
            </p>
            {/* The box sets the width, since the select fills whatever it is in. */}
            <div className="max-w-xs">
              <select
                aria-label={`Stage for ${found.name}`}
                className={inputClass}
                value={choices[found.key] ?? found.stage ?? ''}
                onChange={(event) => onChoose(found.key, event.target.value as StageKey)}
              >
                <option value="" disabled>
                  Choose a stage
                </option>
                {STAGES.map((stage) => (
                  <option key={stage.key} value={stage.key}>
                    {stage.name}
                  </option>
                ))}
              </select>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
