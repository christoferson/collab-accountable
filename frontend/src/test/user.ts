import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';

/**
 * A person at the keyboard and mouse. It looks for `pointer-events` once per element rather than before every event,
 * and doesn't pause between keys, which keeps a test under a second.
 */
export const user = () => userEvent.setup({ delay: null, pointerEventsCheck: PointerEventsCheckLevel.EachTarget });
