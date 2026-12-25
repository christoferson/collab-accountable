const TONES = [
  'bg-sea-green text-midnight',
  'bg-marigold text-midnight',
  'bg-coral text-midnight',
  'bg-cerulean text-white',
  'bg-raspberry text-white',
];

/** Initials in a colored circle. The color follows the record's id, so a record keeps its color everywhere. */
export function Avatar({ name, id, size = 'sm' }: { name: string; id: number; size?: 'sm' | 'lg' }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
  const box = size === 'lg' ? 'size-14 text-xl' : 'size-7 text-[11px]';
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-bold ${box} ${TONES[id % TONES.length]}`}
    >
      {initials}
    </span>
  );
}
