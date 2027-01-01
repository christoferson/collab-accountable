"""Made-up HubSpot exports, built in memory so that no spreadsheet is committed."""

import csv
import io

from openpyxl import Workbook

COMPANIES = ["Record ID", "Company name", "Company Domain Name", "Industry", "City"]
CONTACTS = ["Record ID", "First Name", "Last Name", "Email", "Phone Number", "Job Title", "Associated Company",
            "Associated Company IDs"]  # fmt: skip
DEALS = ["Record ID", "Deal Name", "Deal Stage", "Amount", "Currency", "Close Date", "Associated Contact",
         "Associated Contact IDs", "Associated Company", "Associated Company IDs"]  # fmt: skip


def company(**changes: object) -> dict:
    return {"Record ID": "501", "Company name": "Kite Works", "Company Domain Name": "kite.example.com",
            "Industry": "Software", "City": "Kobe", **changes}  # fmt: skip


def contact(**changes: object) -> dict:
    return {"Record ID": "101", "First Name": "Alex", "Last Name": "Rivera", "Email": "alex@example.com",
            "Phone Number": "+1 555 0134", "Job Title": "Buyer", "Associated Company": "Kite Works",
            "Associated Company IDs": "501", **changes}  # fmt: skip


def deal(**changes: object) -> dict:
    return {"Record ID": "901", "Deal Name": "Pilot", "Deal Stage": "Contract Sent", "Amount": "18000",
            "Currency": "USD", "Close Date": "2027-01-20 17:00", "Associated Contact": "Alex Rivera (alex@example.com)",
            "Associated Contact IDs": "101", "Associated Company": "Kite Works", "Associated Company IDs": "501",
            **changes}  # fmt: skip


def csv_file(columns: list[str], rows: list[dict]) -> bytes:
    text = io.StringIO()
    writer = csv.DictWriter(text, columns)
    writer.writeheader()
    writer.writerows(rows)
    return text.getvalue().encode("utf-8-sig")


def workbook(*sheets: tuple[str, list[str], list[dict]]) -> bytes:
    book = Workbook()
    book.remove(book.worksheets[0])
    for title, columns, rows in sheets:
        sheet = book.create_sheet(title)
        sheet.append(columns)
        for row in rows:
            sheet.append([row.get(column) for column in columns])
    data = io.BytesIO()
    book.save(data)
    return data.getvalue()


def three_files(
    companies: list[dict] | None = None, contacts: list[dict] | None = None, deals: list[dict] | None = None
) -> list[tuple[str, bytes]]:
    return [
        ("companies.csv", csv_file(COMPANIES, [company()] if companies is None else companies)),
        ("contacts.csv", csv_file(CONTACTS, [contact()] if contacts is None else contacts)),
        ("deals.csv", csv_file(DEALS, [deal()] if deals is None else deals)),
    ]
