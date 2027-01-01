"""Uploaded files to rows of text. Everything here comes from outside, so each value is put into one form."""

import csv
import io
import zipfile
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import date, datetime

from openpyxl import load_workbook

from backend.app.domain.errors import ValidationFailed

MAX_FILES = 3
MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_UNPACKED_BYTES = 20 * 1024 * 1024
MAX_ROWS = 1000

# The columns each type needs, as a message names them.
NEEDED = {
    "companies": ("Company name",),
    "contacts": ("First Name", "Last Name", "Associated Company"),
    "deals": ("Deal Name", "Deal Stage", "Close Date", "Associated Company"),
}


@dataclass(frozen=True)
class Row:
    number: int
    # By column name in lower case. A column the file doesn't have reads as empty.
    values: dict[str, str]

    def get(self, column: str) -> str:
        return self.values.get(column.lower(), "")


@dataclass(frozen=True)
class Table:
    source: str
    rows: list[Row]


def refused(message: str) -> ValidationFailed:
    return ValidationFailed({"files": message})


def _text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M")
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    # Postgres can't store a null character, and it would fail the whole import.
    return str(value).replace("\x00", "").strip()


def _kind(columns: set[str]) -> str | None:
    # A contacts export has a "Company Name" column too, so companies are looked for last.
    if columns & {"deal name", "deal stage"}:
        return "deals"
    if columns & {"first name", "last name"}:
        return "contacts"
    return "companies" if "company name" in columns else None


def _table(filename: str, source: str, lines: Iterable[Sequence[object]]) -> tuple[str, Table] | None:
    """One sheet or CSV file, or nothing if it is blank."""
    header: list[str] = []
    rows: list[Row] = []
    for number, line in enumerate(lines, start=1):
        cells = [_text(cell) for cell in line]
        if not any(cells):
            continue
        if not header:
            header = [cell.lower() for cell in cells]
            continue
        rows.append(Row(number, dict(zip(header, cells, strict=False))))
        if len(rows) > MAX_ROWS:
            raise refused(f"{filename} has more than {MAX_ROWS} rows. Export fewer records at a time.")
    if not header:
        return None
    kind = _kind(set(header))
    if kind is None:
        raise refused(
            f"{filename} doesn't look like companies, contacts or deals. Choose a file exported from HubSpot."
        )
    missing = [column for column in NEEDED[kind] if column.lower() not in header]
    if missing:
        raise refused(f"{filename} has no column {', '.join(missing)}. Export it again with that information.")
    return kind, Table(source, rows)


def _csv_tables(filename: str, data: bytes) -> list[tuple[str, Table] | None]:
    try:
        lines = list(csv.reader(io.StringIO(data.decode("utf-8-sig"), newline="")))
    except (UnicodeDecodeError, csv.Error) as error:
        raise refused(f"{filename} can't be read. Export it from HubSpot again.") from error
    return [_table(filename, filename, lines)]


def _workbook_tables(filename: str, data: bytes) -> list[tuple[str, Table] | None]:
    """Values only: a formula gives the value stored with it, and no formula or macro is run."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if sum(part.file_size for part in archive.infolist()) > MAX_UNPACKED_BYTES:
                raise refused(f"{filename} is too big once unpacked. Export fewer records at a time.")
        book = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        tables = []
        for sheet in book.worksheets:
            # Some programs write the sheet's size wrongly, which would cut rows off.
            sheet.reset_dimensions()
            tables.append(_table(filename, sheet.title, sheet.iter_rows(values_only=True)))
        return tables
    except ValidationFailed:
        raise
    except Exception as error:
        # A damaged workbook can fail in many ways, and each means the same to the person.
        raise refused(f"{filename} can't be read. Export it from HubSpot again.") from error


def _tables(filename: str, data: bytes) -> list[tuple[str, Table] | None]:
    if len(data) > MAX_FILE_BYTES:
        raise refused(f"{filename} is over 2 MB. Export fewer records at a time.")
    if filename.lower().endswith(".csv"):
        return _csv_tables(filename, data)
    if filename.lower().endswith(".xlsx"):
        return _workbook_tables(filename, data)
    raise refused(f"{filename} isn't an .xlsx or .csv file. Choose the file HubSpot gave you.")


def read_files(uploaded: list[tuple[str, bytes]]) -> dict[str, Table]:
    """The companies, contacts and deals found, keyed by those words."""
    if len(uploaded) > MAX_FILES:
        raise refused(f"Choose up to {MAX_FILES} files.")
    found: dict[str, Table] = {}
    for filename, data in uploaded:
        for table in _tables(filename, data):
            if table is None:
                continue
            kind, rows = table
            if kind in found:
                raise refused(f"{filename} holds {kind}, which another file already gave. Choose only one of them.")
            found[kind] = rows
    if not found:
        raise refused("There is nothing in those files. Choose files exported from HubSpot.")
    return found
