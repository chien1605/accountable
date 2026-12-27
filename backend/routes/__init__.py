"""What the routes share: the database, the time, and reading records."""

from datetime import date, datetime
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import Connection, Select, Table, select

from backend.database import Database


def get_database(request: Request) -> Database:
    return request.app.state.database


def get_now() -> datetime:
    """The computer's local time. Tests replace it."""
    return datetime.now()


def get_today(now: Annotated[datetime, Depends(get_now)]) -> date:
    return now.date()


Db = Annotated[Database, Depends(get_database)]
Now = Annotated[datetime, Depends(get_now)]
Today = Annotated[date, Depends(get_today)]


def fetch(conn: Connection, query: Select) -> list[dict]:
    return [dict(row._mapping) for row in conn.execute(query)]


def find(conn: Connection, table: Table, record_id: int, name: str) -> dict:
    """The record, or a 404."""
    found = fetch(conn, select(table).where(table.c.id == record_id))
    if not found:
        raise HTTPException(404, f"{name} not found")
    return found[0]


def check_link(conn: Connection, table: Table, record_id: int | None, name: str) -> None:
    """Refuses a link to a record that does not exist."""
    if record_id is not None and conn.scalar(select(table.c.id).where(table.c.id == record_id)) is None:
        raise HTTPException(422, f"{name} not found")
