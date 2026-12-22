from datetime import UTC, date, datetime

# The one place that says what "today" and "now" are. Tests replace these.


def today() -> date:
    """The local calendar date of the computer the app runs on."""
    return datetime.now().astimezone().date()


def now() -> datetime:
    """The current moment, in UTC."""
    return datetime.now(UTC)
