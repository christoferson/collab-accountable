import { Search } from 'lucide-react';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContactList, useDealList, useOrganizationList } from '../../api/lookups';
import { findMatches, type Match } from './match';

const panel = 'absolute top-full left-0 z-20 mt-2 w-full rounded-panel bg-panel p-2 shadow-dialog';

/**
 * The list under the box. It is only drawn while there is something to search for, so no records are asked for
 * until then. The box keeps the focus, and owns which match is chosen.
 */
function Results({
  query,
  listId,
  chosen,
  onMatches,
  onOpen,
}: {
  query: string;
  listId: string;
  chosen: number;
  onMatches: (matches: Match[]) => void;
  onOpen: (match: Match) => void;
}) {
  const organizations = useOrganizationList();
  const contacts = useContactList();
  const deals = useDealList();
  const lists = [organizations, contacts, deals];

  const groups =
    organizations.data && contacts.data && deals.data
      ? findMatches(query, { organizations: organizations.data, contacts: contacts.data, deals: deals.data })
      : null;
  const matches = groups?.flatMap((group) => group.matches) ?? [];
  const addresses = matches.map((match) => match.to).join();

  useEffect(() => {
    onMatches(matches);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `addresses` says when the matches change
  }, [addresses, onMatches]);

  const chosenId = matches.length > 0 ? `${listId}-${chosen}` : undefined;
  useEffect(() => {
    if (chosenId) document.getElementById(chosenId)?.scrollIntoView?.({ block: 'nearest' });
  }, [chosenId]);

  let message: string | null = null;
  if (!groups) message = lists.some((list) => list.isError) ? 'Could not search. Try again.' : 'Searching';
  else if (matches.length === 0) message = 'No matches';

  return (
    <div className={panel}>
      <p role="status" className={message ? 'px-3 py-2 text-ink-2' : 'sr-only'}>
        {message ?? `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`}
      </p>
      {groups && matches.length > 0 && (
        <div id={listId} role="listbox" aria-label="Matches" className="max-h-[420px] overflow-y-auto">
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title}>
              <p aria-hidden className="px-3 pt-2 pb-1 text-[13px] font-bold tracking-wide text-ink-2 uppercase">
                {group.title}
              </p>
              {group.matches.map((match) => {
                const index = matches.findIndex((candidate) => candidate.to === match.to);
                return (
                  <button
                    key={match.to}
                    id={`${listId}-${index}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={index === chosen}
                    // Keeps the focus in the box, so the list is still there when the click lands.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onOpen(match)}
                    className="flex w-full flex-col rounded-[10px] px-3 py-1.5 text-left hover:bg-page aria-selected:bg-page"
                  >
                    <span className="font-medium">{match.name}</span>
                    {match.organization && <span className="text-sm text-ink-2">{match.organization}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Finds an organization, contact or deal by part of its name, from any screen. */
export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(0);
  const [matches, setMatches] = useState<Match[]>([]);
  const listId = useId();
  const navigate = useNavigate();

  const showing = open && query.trim() !== '';
  const listed = showing && matches.length > 0;

  function type(text: string) {
    setQuery(text);
    setChosen(0);
    setOpen(true);
  }

  function openMatch(match: Match) {
    setQuery('');
    setOpen(false);
    void navigate(match.to);
  }

  function handleKeys(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      // Otherwise a search box empties itself as well.
      event.preventDefault();
      setOpen(false);
    } else if (listed && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setChosen((chosen + step + matches.length) % matches.length);
    } else if (listed && event.key === 'Enter' && matches[chosen]) {
      event.preventDefault();
      openMatch(matches[chosen]);
    }
  }

  return (
    <div className="relative max-w-md">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" aria-hidden />
      <input
        type="text"
        role="combobox"
        aria-label="Search everything"
        aria-expanded={listed}
        aria-controls={listed ? listId : undefined}
        aria-activedescendant={listed ? `${listId}-${chosen}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Search everything"
        value={query}
        onChange={(event) => type(event.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeys}
        className="h-10 w-full rounded-control bg-panel pr-3 pl-9 shadow-panel outline-offset-2 focus-visible:outline-2 focus-visible:outline-cerulean"
      />
      {showing && <Results query={query} listId={listId} chosen={chosen} onMatches={setMatches} onOpen={openMatch} />}
    </div>
  );
}
