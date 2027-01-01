"""Reading uploaded files (M2, M3, M17)."""

import io
import zipfile
from datetime import datetime

import pytest

from backend.app.domain.errors import ValidationFailed
from backend.app.importer import files
from backend.tests import import_files as made


def _values(tables: dict) -> dict:
    return {kind: [row.values for row in table.rows] for kind, table in tables.items()}


def test_a_workbook_and_three_csv_files_give_the_same_rows_whatever_their_names() -> None:
    book = made.workbook(
        ("One", made.DEALS, [made.deal()]),
        ("Two", made.COMPANIES, [made.company()]),
        ("Three", made.CONTACTS, [made.contact()]),
    )

    from_book = files.read_files([("export.xlsx", book)])
    from_csv = files.read_files([(f"{i}.csv", data) for i, (_, data) in enumerate(made.three_files())])

    assert _values(from_book) == _values(from_csv)
    assert set(from_book) == {"companies", "contacts", "deals"}
    assert from_book["deals"].rows[0].number == 2
    assert from_book["deals"].source == "One"


def test_column_names_match_whatever_their_capitals_and_spaces() -> None:
    data = b" company NAME ,extra\nKite Works,x\n\n,\n"

    table = files.read_files([("a.csv", data)])["companies"]

    assert [(row.number, row.values["company name"]) for row in table.rows] == [(2, "Kite Works")]


def test_numbers_and_dates_in_a_workbook_read_like_text() -> None:
    row = made.deal(**{"Record ID": 901.0, "Amount": 18000, "Close Date": datetime(2027, 1, 20, 17, 0)})

    values = files.read_files([("a.xlsx", made.workbook(("Deals", made.DEALS, [row])))])["deals"].rows[0].values

    assert (values["record id"], values["amount"], values["close date"]) == ("901", "18000", "2027-01-20 17:00")


def test_a_null_character_is_dropped_because_the_database_cannot_store_it() -> None:
    data = made.csv_file(made.COMPANIES, [made.company(**{"Company name": "Kite\x00 Works\x00"})])

    values = files.read_files([("a.csv", data)])["companies"].rows[0].values

    assert values["company name"] == "Kite Works"


def test_a_formula_is_never_read_as_its_formula() -> None:
    book = made.workbook(("Companies", made.COMPANIES, [made.company(Industry="=1+1")]))

    values = files.read_files([("a.xlsx", book)])["companies"].rows[0].values

    # No value was stored with the formula, so the cell is empty.
    assert values["industry"] == ""


def _unpacks_too_large() -> bytes:
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("xl/workbook.xml", b"0" * (files.MAX_UNPACKED_BYTES + 1))
    return data.getvalue()


ONE_COMPANY = made.csv_file(made.COMPANIES, [made.company()])


@pytest.mark.parametrize(
    ("uploaded", "message"),
    [
        ([("big.csv", b"a" * (files.MAX_FILE_BYTES + 1))], "big.csv is over 2 MB."),
        ([("old.xls", b"x")], "old.xls isn't an .xlsx or .csv file."),
        ([("bad.xlsx", b"not a workbook")], "bad.xlsx can't be read."),
        ([("latin.csv", "Company name\nKöln\n".encode("latin-1"))], "latin.csv can't be read."),
        ([("a.csv", b"Name,Town\nA,B\n")], "a.csv doesn't look like companies, contacts or deals."),
        ([("d.csv", b"Deal Name,Deal Stage\nA,B\n")], "d.csv has no column Close Date, Associated Company."),
        (
            [("many.csv", made.csv_file(made.COMPANIES, [made.company()] * (files.MAX_ROWS + 1)))],
            "many.csv has more than 1000 rows.",
        ),
        ([("a.csv", ONE_COMPANY), ("b.csv", ONE_COMPANY)], "b.csv holds companies, which another file already gave."),
        ([("a.csv", ONE_COMPANY)] * 4, "Choose up to 3 files."),
        ([("bomb.xlsx", _unpacks_too_large())], "bomb.xlsx is too big once unpacked."),
        ([("empty.csv", b"")], "There is nothing in those files."),
    ],
    ids=["big", "type", "broken", "encoding", "unknown", "column", "rows", "twice", "files", "bomb", "empty"],
)
def test_a_file_that_cannot_be_used_is_refused_with_a_plain_message(uploaded: list, message: str) -> None:
    with pytest.raises(ValidationFailed) as refused:
        files.read_files(uploaded)

    assert refused.value.errors["files"].startswith(message)
    # Each message goes on to say what to do.
    assert refused.value.errors["files"].split(". ")[-1].startswith(("Export", "Choose", "Split"))
