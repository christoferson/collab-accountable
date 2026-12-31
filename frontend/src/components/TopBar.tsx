import { Sparkles } from 'lucide-react';
import type { RefObject } from 'react';
import { UserMenu } from '../features/account/UserMenu';
import { GlobalSearch } from '../features/search/GlobalSearch';
import { buttonClass } from './States';

/** Above every screen: search on the left, the Copilot and the signed-in person on the right. */
interface Props {
  copilotOpen: boolean;
  copilotButton: RefObject<HTMLButtonElement | null>;
  onCopilot: () => void;
}

export function TopBar({ copilotOpen, copilotButton, onCopilot }: Props) {
  return (
    <header className="mb-4 flex items-center justify-between gap-4">
      <div className="min-w-0 flex-1">
        <GlobalSearch />
      </div>
      <div className="flex items-center gap-3">
        <button
          ref={copilotButton}
          type="button"
          aria-expanded={copilotOpen}
          onClick={onCopilot}
          className={`${buttonClass('secondary')} shadow-panel`}
        >
          <Sparkles className="size-4" aria-hidden />
          Copilot
        </button>
        <UserMenu />
      </div>
    </header>
  );
}
