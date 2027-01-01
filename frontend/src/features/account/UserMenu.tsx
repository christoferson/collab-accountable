import { LogOut, Monitor, Moon, Settings, Sun, Upload } from 'lucide-react';
import { useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { readTheme, saveTheme, type Theme } from '../../utils/theme';
import { useAuth } from '../auth/useAuth';

const THEMES: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

/** Light, Dark or System, as one set of radio buttons: the arrow keys move between them. */
function ThemeChoice() {
  const [theme, setTheme] = useState(readTheme);

  function choose(value: Theme) {
    saveTheme(value);
    setTheme(value);
  }

  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="flex gap-1 rounded-control bg-page p-1">
        {THEMES.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className="flex flex-1 cursor-pointer flex-col items-center gap-1 rounded-[6px] py-1.5 text-sm font-semibold text-ink-2 hover:text-ink has-checked:bg-panel has-checked:text-ink has-checked:shadow-panel has-focus-visible:outline-2 has-focus-visible:outline-cerulean"
          >
            <input
              type="radio"
              name="theme"
              className="sr-only"
              checked={theme === value}
              onChange={() => choose(value)}
            />
            <Icon className="size-4" aria-hidden />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The person's initials, opening their name and email, the theme choice and sign out. */
export function UserMenu() {
  const { me, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const initials = useRef<HTMLButtonElement>(null);

  // The chosen link goes away with the menu, so the focus returns to the initials rather than being lost.
  function closeAfterChoosing() {
    setOpen(false);
    initials.current?.focus();
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    setOpen(false);
    initials.current?.focus();
  }

  function closeOnLeaving(event: FocusEvent) {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    // Escape closes it from whichever control inside has the focus.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="relative" onBlur={closeOnLeaving} onKeyDown={closeOnEscape}>
      <button
        ref={initials}
        type="button"
        aria-label={`Account of ${me.name}`}
        aria-expanded={open}
        onClick={(event) => {
          // Safari doesn't focus a clicked button by itself, and the menu closes when the focus leaves.
          event.currentTarget.focus();
          setOpen(!open);
        }}
        className="grid size-10 place-items-center rounded-full bg-sea-green font-bold text-midnight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cerulean"
      >
        {me.initials}
      </button>
      {open && (
        <div
          role="group"
          aria-label="Account"
          // A click on the blank parts keeps the focus inside, so the menu stays open.
          tabIndex={-1}
          className="absolute right-0 z-20 mt-2 flex w-64 flex-col gap-2 rounded-panel bg-panel p-2 shadow-dialog outline-none"
        >
          <div className="min-w-0 px-3 pt-2 break-words">
            <p className="font-semibold">{me.name}</p>
            {me.email !== me.name && <p className="text-sm text-ink-2">{me.email}</p>}
          </div>
          <ThemeChoice />
          <Link
            to="/settings"
            onClick={closeAfterChoosing}
            className="flex h-11 items-center gap-3 rounded-[10px] px-3 font-medium text-ink-2 hover:bg-page focus-visible:outline-2 focus-visible:outline-cerulean"
          >
            <Settings className="size-5" aria-hidden />
            Company settings
          </Link>
          <Link
            to="/import"
            onClick={closeAfterChoosing}
            className="flex h-11 items-center gap-3 rounded-[10px] px-3 font-medium text-ink-2 hover:bg-page focus-visible:outline-2 focus-visible:outline-cerulean"
          >
            <Upload className="size-5" aria-hidden />
            Import from HubSpot
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex h-11 items-center gap-3 rounded-[10px] px-3 font-medium text-ink-2 hover:bg-page focus-visible:outline-2 focus-visible:outline-cerulean"
          >
            <LogOut className="size-5" aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
