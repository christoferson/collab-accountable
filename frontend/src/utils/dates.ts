import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';

/** Today as a calendar date ("2026-06-15") in this computer's time zone. */
export function todayIso(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}

/** A plain calendar date such as a close date: "15 Jun 2026". Empty or invalid input shows a dash. */
export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '–';
  const date = parseISO(isoDate);
  return isValid(date) ? format(date, 'd MMM yyyy') : '–';
}

/** A moment from the server (ISO 8601 with a Z), shown in this computer's local time: "15 Jun 2026, 14:30". */
export function formatDateTime(isoMoment: string): string {
  const moment = parseISO(isoMoment);
  return isValid(moment) ? format(moment, 'd MMM yyyy, HH:mm') : '–';
}

/** How long ago a moment was, such as "3 days ago". */
export function formatAgo(isoMoment: string, now: Date = new Date()): string {
  const moment = parseISO(isoMoment);
  if (!isValid(moment)) return '–';
  const text = formatDistanceToNowStrict(moment, { addSuffix: true });
  return now.getTime() - moment.getTime() < 60_000 ? 'just now' : text;
}
