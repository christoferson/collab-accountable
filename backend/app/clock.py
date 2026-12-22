import os
from datetime import UTC, date, datetime

# The one place that says what "today" and "now" are. Tests replace these.
#
# For the end-to-end screenshot tests, ACCOUNTABLE_FIXED_NOW (for example "2026-06-15T12:00:00Z") freezes the clock so
# the sample data and every screen look the same on any day. It is never set when the app is run normally.


def _fixed_now() -> datetime | None:
    value = os.environ.get("ACCOUNTABLE_FIXED_NOW")
    if not value:
        return None
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(UTC)


def today() -> date:
    """The local calendar date of the computer the app runs on."""
    fixed = _fixed_now()
    if fixed is not None:
        return fixed.date()
    return datetime.now().astimezone().date()


def now() -> datetime:
    """The current moment, in UTC."""
    return _fixed_now() or datetime.now(UTC)
