from datetime import date, datetime, time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend.database import Database, metadata
from backend.main import create_app
from backend.routes import get_now


@pytest.fixture
def today() -> date:
    return date(2026, 6, 15)


@pytest.fixture
def clock(today) -> list[datetime]:
    """The time the app sees. A test moves it by replacing the only item."""
    return [datetime.combine(today, time(12))]


@pytest.fixture
def database(tmp_path):
    """A database with the tables and nothing in them."""
    database = Database(tmp_path / "test.db")
    with database.begin() as conn:
        metadata.create_all(conn)
    yield database
    database.engine.dispose()


@pytest.fixture
def seeded(tmp_path, today):
    """A database with the sample data."""
    database = Database(tmp_path / "seeded.db")
    database.prepare(today)
    yield database
    database.engine.dispose()


def _client(database, clock):
    app = create_app(database)
    app.dependency_overrides[get_now] = lambda: clock[0]
    with TestClient(app) as client:
        yield client


@pytest.fixture
def client(database, clock):
    yield from _client(database, clock)


@pytest.fixture
def seeded_client(seeded, clock):
    yield from _client(seeded, clock)


def add(client, resource: str, **body) -> dict:
    response = client.post(f"/api/{resource}", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def get(client, path: str):
    response = client.get(f"/api/{path}")
    assert response.status_code == 200, response.text
    return response.json()


def rows(database: Database, table, *where) -> list[dict]:
    with database.begin() as conn:
        found = conn.execute(select(table).where(*where).order_by(table.c.id))
        return [dict(row._mapping) for row in found]


def count(database: Database, table) -> int:
    with database.begin() as conn:
        return conn.execute(select(func.count()).select_from(table)).scalar_one()


def left_behind(database: Database) -> list[str]:
    """Links that point at a record that is no longer there."""
    found = []
    for table in metadata.sorted_tables:
        for key in table.foreign_keys:
            column, target = key.parent, key.column.table
            missing = (column.is_not(None)) & (column.not_in(select(target.c.id)))
            found += [f"{table.name}.{column.name} {row['id']}" for row in rows(database, table, missing)]
    return found
