import { Moon } from 'lucide-react';
import { useState } from 'react';
import { readTheme, saveTheme } from '../utils/theme';

/** Turns dark mode on and off. */
export function ThemeSwitch() {
  const [dark, setDark] = useState(() => readTheme() === 'dark');

  function toggle() {
    saveTheme(dark ? 'light' : 'dark');
    setDark(!dark);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={toggle}
      className="mt-auto flex h-11 items-center gap-3 rounded-[10px] px-3 font-medium text-ink-2 hover:bg-page focus-visible:outline-2 focus-visible:outline-cerulean"
    >
      <Moon className="size-5" aria-hidden />
      Dark mode
      <span className={`ml-auto flex h-6 w-10 rounded-full p-0.5 ${dark ? 'bg-sea-green' : 'bg-hover'}`} aria-hidden>
        <span className={`size-5 rounded-full bg-panel transition-transform ${dark ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  );
}
