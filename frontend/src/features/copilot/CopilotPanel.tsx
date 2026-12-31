import { Loader2, X } from 'lucide-react';
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { inputClass } from '../../components/RecordDialog';
import { buttonClass } from '../../components/States';
import { Answer } from './Answer';
import { useStatus } from './api';
import { ChangeCard } from './ChangeCard';
import { useConversation, type Entry } from './useConversation';

export const EXAMPLES = [
  'Which deals are going cold?',
  'Which deals are closing this month?',
  'How much revenue do we expect next month?',
];

function Said({ from, text, saved, lookedUp }: Entry) {
  const yours = from === 'you';
  return (
    <div className={yours ? 'ml-8 rounded-card bg-page px-3 py-2' : 'mr-4'}>
      <span className="sr-only">{yours ? 'You:' : 'Copilot:'}</span>
      {saved && <p className="font-semibold">Saved.</p>}
      {yours ? <p className="break-words whitespace-pre-wrap">{text}</p> : <Answer text={text} />}
      {!!lookedUp?.length && <p className="mt-1 text-sm text-ink-2">Looked up: {lookedUp.join(', ')}</p>}
    </div>
  );
}

function Introduction({ disabled, onAsk }: { disabled: boolean; onAsk: (question: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-ink-2">
        Ask about your organizations, contacts and deals, or ask for a change. Nothing changes until you confirm it.
      </p>
      {EXAMPLES.map((example) => (
        <button
          key={example}
          type="button"
          disabled={disabled}
          onClick={() => onAsk(example)}
          className="rounded-card bg-page px-3 py-2 text-left font-medium hover:bg-hover focus-visible:outline-2 focus-visible:outline-cerulean disabled:opacity-60"
        >
          {example}
        </button>
      ))}
    </div>
  );
}

/** Stays mounted while closed, so the conversation is still there when it is opened again (K4). */
export function CopilotPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const conversation = useConversation();
  const { entries, card, draft, error, waiting } = conversation;
  const status = useStatus(open);
  const unavailable = status.data?.available === false;
  const box = useRef<HTMLTextAreaElement>(null);
  const aside = useRef<HTMLElement>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) box.current?.focus();
  }, [open, card]);

  useEffect(() => {
    // Not there in the tests' stand-in for a browser.
    end.current?.scrollIntoView?.({ block: 'end' });
  }, [open, entries, card, error, waiting]);

  // Escape from inside the panel, or with the focus nowhere, such as after a clicked example has gone. Not from
  // a menu, the search box or a dialog, which close themselves.
  useEffect(() => {
    if (!open) return;
    function escape(event: globalThis.KeyboardEvent) {
      const from = event.target as Node;
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (from === document.body || aside.current?.contains(from)) onClose();
    }
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [open, onClose]);

  if (!open) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!unavailable) conversation.send(draft);
  }

  function keys(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.target === box.current)
      submit(event);
  }

  return (
    // Enter sends from the text box.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <aside
      ref={aside}
      aria-label="Copilot"
      // A click on the blank parts keeps the focus inside.
      tabIndex={-1}
      onKeyDown={keys}
      className="fixed top-[68px] right-4 bottom-4 z-10 flex w-[400px] flex-col gap-3 rounded-panel bg-panel p-4 shadow-dialog outline-none"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Copilot</h2>
        <div className="flex items-center gap-1">
          <button type="button" onClick={conversation.clear} className={buttonClass('secondary')}>
            New conversation
          </button>
          <button
            type="button"
            aria-label="Close the Copilot"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-control hover:bg-page focus-visible:outline-2 focus-visible:outline-cerulean"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <div role="log" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        {entries.length === 0 && !unavailable && (
          <Introduction disabled={waiting} onAsk={(question) => conversation.send(question)} />
        )}
        {entries.map((entry, index) => (
          <Said key={index} {...entry} />
        ))}
        {card && <ChangeCard card={card} waiting={waiting} onDecide={conversation.decide} />}
        {waiting && (
          <p role="status" className="flex items-center gap-2 text-ink-2">
            <Loader2 className="size-4 animate-spin text-cerulean" aria-hidden />
            Thinking
          </p>
        )}
        <div ref={end} />
      </div>
      {(unavailable || error) && (
        <p role="alert" className="font-semibold text-danger-text">
          {unavailable ? status.data?.reason : error}
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="copilot-message" className="sr-only">
          Message to the Copilot
        </label>
        <textarea
          id="copilot-message"
          ref={box}
          rows={3}
          maxLength={2000}
          value={draft}
          placeholder="Ask a question"
          onChange={(event) => conversation.setDraft(event.target.value)}
          className={`${inputClass} h-auto resize-none py-2`}
        />
        <button type="submit" disabled={waiting || unavailable || !draft.trim()} className={buttonClass('primary')}>
          Send
        </button>
      </form>
    </aside>
  );
}
