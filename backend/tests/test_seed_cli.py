"""`npm run seed` asks before it replaces a shared database. Nothing here connects to one."""

from pathlib import Path

import pytest

from backend.app.seed import cli

SHARED = "postgresql://someone:s3cret@db.invalid:5432/postgres"


@pytest.fixture
def seeded_urls(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    """Stands in for the database, and records which one would have been replaced."""
    replaced: list[str] = []

    class Engine:
        def __init__(self, url: str) -> None:
            self.url = url

        def begin(self):
            replaced.append(self.url)
            return self

        def __enter__(self) -> None:
            return None

        def __exit__(self, *_: object) -> None:
            return None

        def dispose(self) -> None:
            return None

    monkeypatch.setattr(cli, "upgrade_to_head", lambda _url: None)
    monkeypatch.setattr(cli, "make_engine", Engine)
    monkeypatch.setattr(cli, "seed_database", lambda _conn, _today: None)
    return replaced


@pytest.mark.parametrize("answer", ["", "y", "no", "YES"])
def test_anything_but_yes_leaves_a_shared_database_alone(
    answer: str, seeded_urls: list[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DATABASE_URL", SHARED)
    monkeypatch.setattr("builtins.input", lambda _prompt: answer)

    with pytest.raises(SystemExit, match="Nothing was changed"):
        cli.main()

    assert seeded_urls == []


def test_yes_replaces_it_after_naming_it_without_its_password(
    seeded_urls: list[str], monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("DATABASE_URL", SHARED)
    monkeypatch.setattr("builtins.input", lambda _prompt: "yes")

    cli.main()

    printed = capsys.readouterr().out
    assert "db.invalid:5432/postgres" in printed
    assert "s3cret" not in printed
    assert seeded_urls == [SHARED]


def test_a_local_database_is_replaced_without_asking(
    tmp_path: Path, seeded_urls: list[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    url = f"sqlite:///{(tmp_path / 'local.db').as_posix()}"
    monkeypatch.setenv("DATABASE_URL", url)
    monkeypatch.setattr("builtins.input", lambda _prompt: pytest.fail("Should not ask."))

    cli.main()

    assert seeded_urls == [url]
