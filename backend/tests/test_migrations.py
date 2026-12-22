from pathlib import Path

from sqlalchemy import create_engine, inspect

from backend.app.db.migrate import is_new_database, upgrade_to_head


def test_a_missing_database_is_new(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'fresh.db').as_posix()}"

    assert is_new_database(url) is True


def test_upgrading_an_empty_database_works(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'fresh.db').as_posix()}"

    upgrade_to_head(url)

    engine = create_engine(url)
    try:
        assert inspect(engine).get_table_names() == ["alembic_version"]
    finally:
        engine.dispose()
    assert is_new_database(url) is False
