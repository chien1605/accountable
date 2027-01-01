"""The five tables, the engine, and creating and filling a new database."""

import os
import threading
from collections.abc import Generator
from contextlib import contextmanager
from datetime import date
from pathlib import Path

from sqlalchemy import (
    Boolean,
    Column,
    Connection,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
    insert,
    inspect,
)

ROOT = Path(__file__).resolve().parent.parent

metadata = MetaData()


def _table(name: str, *columns: Column) -> Table:
    # AUTOINCREMENT, so that the id of a deleted record is never used again.
    return Table(
        name,
        metadata,
        Column("id", Integer, primary_key=True),
        *columns,
        sqlite_autoincrement=True,
    )


def _text(name: str) -> Column:
    return Column(name, String, nullable=False, default="")


# SQLite does not enforce the links below. What a delete does to them is in deletes.py.
organization = _table(
    "organization",
    Column("name", String, nullable=False),
    _text("website"),
    _text("industry"),
    _text("notes"),
)

contact = _table(
    "contact",
    Column("name", String, nullable=False),
    _text("email"),
    _text("phone"),
    _text("job_title"),
    Column("organization_id", ForeignKey("organization.id")),
    Column("status", String, nullable=False),
)

deal = _table(
    "deal",
    Column("name", String, nullable=False),
    Column("organization_id", ForeignKey("organization.id"), nullable=False),
    Column("contact_id", ForeignKey("contact.id")),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Integer, nullable=False),
)

activity = _table(
    "activity",
    Column("type", String, nullable=False),
    Column("contact_id", ForeignKey("contact.id")),
    Column("deal_id", ForeignKey("deal.id")),
    Column("description", String, nullable=False),
    Column("happened_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
)

stage_change = _table(
    "stage_change",
    Column("deal_id", ForeignKey("deal.id"), nullable=False),
    # Empty when the deal was added.
    Column("from_stage", String),
    Column("to_stage", String, nullable=False),
    Column("changed_at", DateTime, nullable=False),
)


def insert_row(conn: Connection, table: Table, **values) -> int:
    """Adds a record and returns its new id."""
    return conn.execute(insert(table).values(**values).returning(table.c.id)).scalar_one()


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or ROOT / "data" / "accountable.db")


class Database:
    def __init__(self, path: Path | None = None):
        self.path = path or database_path()
        # autocommit=False puts schema changes inside the transaction too, so that a
        # reset happens completely or not at all.
        self.engine = create_engine(
            f"sqlite:///{self.path}", connect_args={"autocommit": False, "timeout": 10}
        )
        self._lock = threading.Lock()

    @contextmanager
    def begin(self) -> Generator[Connection]:
        """One transaction at a time, which is plenty for one person."""
        with self._lock, self.engine.begin() as conn:
            yield conn

    def prepare(self, today: date) -> None:
        """Creates and fills the database, only when it is new."""
        from backend import seed

        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.begin() as conn:
            if not inspect(conn).has_table(deal.name):
                metadata.create_all(conn)
                seed.fill(conn, today)

    def reset(self, today: date) -> None:
        """Puts the sample data back. The file stays, so the app can have it open."""
        from backend import seed

        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.begin() as conn:
            metadata.drop_all(conn)
            metadata.create_all(conn)
            seed.fill(conn, today)
