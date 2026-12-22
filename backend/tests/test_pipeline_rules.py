import json

import pytest

from backend.app.config import REPO_ROOT
from backend.app.domain.pipeline import expected_revenue, reorder

CASES = json.loads((REPO_ROOT / "shared" / "expected-revenue-cases.json").read_text())["cases"]


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
def test_expected_revenue_matches_the_shared_cases(case: dict) -> None:
    assert expected_revenue([tuple(deal) for deal in case["deals"]]) == case["expected"]


def test_reorder_into_a_column() -> None:
    assert reorder([1, 2, 3], 9, 0) == [9, 1, 2, 3]
    assert reorder([1, 2, 3], 9, 2) == [1, 2, 9, 3]
    assert reorder([1, 2, 3], 9, 3) == [1, 2, 3, 9]
    assert reorder([], 9, 0) == [9]


def test_reorder_within_a_column_counts_places_without_the_moved_card() -> None:
    assert reorder([1, 2, 3, 4], 1, 2) == [2, 3, 1, 4]
    assert reorder([1, 2, 3, 4], 4, 0) == [4, 1, 2, 3]
    assert reorder([1, 2, 3, 4], 2, 2) == [1, 3, 2, 4]
    assert reorder([1, 2, 3], 2, 1) == [1, 2, 3]


def test_reorder_refuses_a_place_outside_the_column() -> None:
    with pytest.raises(IndexError):
        reorder([1, 2], 9, 3)
    with pytest.raises(IndexError):
        reorder([1, 2], 9, -1)
