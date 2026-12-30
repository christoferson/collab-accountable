"""Pure rules for the pipeline: where cards sit in a column, and expected revenue."""

from collections.abc import Iterable


def reorder(column: list[int], deal_id: int, index: int) -> list[int]:
    """The ids of a column after `deal_id` is placed at `index` (0 is the top).

    `column` may or may not already hold the deal, so it works for a move within a column and into one.
    The index counts positions in the column once the deal has been taken out of it.
    """
    others = [other for other in column if other != deal_id]
    if not 0 <= index <= len(others):
        raise IndexError(f"index {index} is outside a column of {len(others)} other cards")
    return [*others[:index], deal_id, *others[index:]]


def expected_revenue(deals: Iterable[tuple[int, int]]) -> int:
    """Expected revenue of (value, probability) pairs: add up value x probability as whole numbers,
    divide by 100 and round half up once, at the end."""
    total = sum(value * probability for value, probability in deals)
    return (total + 50) // 100


def expected_revenue_by_group(groups: Iterable[Iterable[tuple[int, int]]]) -> list[int]:
    """The expected revenue of each group, rounded so that the groups add up to `expected_revenue` of them all:
    each is the rounded total up to and including it, less the rounded total before it."""
    seen: list[tuple[int, int]] = []
    amounts = []
    before = 0
    for group in groups:
        seen.extend(group)
        total = expected_revenue(seen)
        amounts.append(total - before)
        before = total
    return amounts
