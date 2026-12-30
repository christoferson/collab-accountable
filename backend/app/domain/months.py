"""Calendar months, each named by its first day."""

from datetime import date


def first_of_month(day: date, months_later: int = 0) -> date:
    """The first day of the month `months_later` after the one `day` is in. A negative number goes back."""
    index = day.year * 12 + (day.month - 1) + months_later
    return date(index // 12, index % 12 + 1, 1)
