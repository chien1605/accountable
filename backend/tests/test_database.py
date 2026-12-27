from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, update

from backend import seed
from backend.database import Database, metadata, organization
from backend.main import create_app
from backend.tests.conftest import count, rows


@pytest.fixture
def path(tmp_path):
    return tmp_path / "data" / "accountable.db"


def start(path) -> Database:
    """What starting the app does, then stops it again."""
    database = Database(path)
    with TestClient(create_app(database)) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
    return database


def rename_first(database, name):
    with database.begin() as conn:
        conn.execute(update(organization).where(organization.c.id == 1).values(name=name))


def test_new_database_is_created_and_filled(path):
    database = start(path)

    assert path.exists()
    assert count(database, organization) == len(seed.ORGANIZATIONS)


def test_changes_survive_a_restart_and_sample_data_is_not_added_twice(path):
    rename_first(start(path), "Renamed")

    database = start(path)

    assert rows(database, organization)[0]["name"] == "Renamed"
    assert count(database, organization) == len(seed.ORGANIZATIONS)


def test_an_emptied_database_stays_empty_after_a_restart(path):
    database = start(path)
    with database.begin() as conn:
        for table in reversed(metadata.sorted_tables):
            conn.execute(delete(table))

    database = start(path)

    assert [count(database, table) for table in metadata.sorted_tables] == [0] * 5


def test_reset_brings_back_the_sample_data_while_the_app_has_it_open(path):
    database = Database(path)
    with TestClient(create_app(database)):
        rename_first(database, "Renamed")
        with database.begin() as conn:
            conn.execute(delete(organization).where(organization.c.id == 2))

        # npm run seed is a second process, so it has a connection of its own.
        Database(path).reset(date.today())

        found = rows(database, organization)
        assert [row["name"] for row in found] == [row[0] for row in seed.ORGANIZATIONS]
        assert [row["id"] for row in found] == list(range(1, len(seed.ORGANIZATIONS) + 1))


def test_a_reset_that_fails_changes_nothing(path, monkeypatch):
    database = start(path)
    rename_first(database, "Renamed")

    def fail(conn, today):
        raise RuntimeError("stopped half way")

    monkeypatch.setattr(seed, "fill", fail)
    with pytest.raises(RuntimeError):
        database.reset(date.today())

    assert rows(database, organization)[0]["name"] == "Renamed"


def test_the_seed_command_resets_the_database_it_is_pointed_at(path, monkeypatch, capsys):
    rename_first(start(path), "Renamed")
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))

    seed.main()

    assert rows(Database(path), organization)[0]["name"] == seed.ORGANIZATIONS[0][0]
    assert str(path) in capsys.readouterr().out
