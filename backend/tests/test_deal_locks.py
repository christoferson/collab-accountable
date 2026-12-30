"""Two people changing cards at once must take turns. SQLite has no row locks and the tests have no Postgres server,
so this checks what each change would send to Postgres: the lock, before anything about deals is read."""

from collections.abc import Callable
from typing import cast

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.dialects import postgresql
from sqlalchemy.engine import Engine

from backend.tests.conftest import deal_body

CHANGES: dict[str, Callable] = {
    "creating": lambda client, deal: client.post("/api/deals", json=deal_body(deal["organization_id"])),
    "moving": lambda client, deal: client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "index": 0}),
    "editing the stage": lambda client, deal: client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"}),
    "editing only the name": lambda client, deal: client.patch(f"/api/deals/{deal['id']}", json={"name": "New"}),
}


@pytest.mark.parametrize("change", CHANGES.values(), ids=CHANGES)
def test_deals_are_locked_before_they_are_read(client: TestClient, organization: dict, change: Callable) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"])).json()
    engine: Engine = cast(FastAPI, client.app).state.engine
    statements: list[str] = []

    def record(_conn, statement, *_) -> None:
        statements.append(str(statement.compile(dialect=postgresql.dialect())))

    event.listen(engine, "before_execute", record)

    assert change(client, deal).is_success

    first = next(statement for statement in statements if "deals" in statement)
    assert first.endswith("FOR UPDATE")
