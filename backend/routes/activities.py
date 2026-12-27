"""Logging activities, and the timelines that show them with changes of stage."""

from datetime import date, datetime

from fastapi import APIRouter
from sqlalchemy import ColumnElement, Connection, delete, insert, or_, select, update

from backend import rules
from backend.database import activity, contact, deal, stage_change
from backend.routes import Db, Today, check_link, fetch, find
from backend.schemas import Activity, ActivityIn, TimelineEntry

router = APIRouter(tags=["activities"])


def activity_entries(conn: Connection, today: date, *where: ColumnElement, limit=None) -> list[dict]:
    query = (
        select(activity, deal.c.name.label("deal_name"))
        .select_from(activity.outerjoin(deal, activity.c.deal_id == deal.c.id))
        .where(*where)
        .order_by(activity.c.happened_at.desc(), activity.c.id.desc())
        .limit(limit)
    )
    return [
        {
            **row,
            "kind": "activity",
            "overdue": rules.is_overdue(row["follow_up_date"], row["done"], today),
        }
        for row in fetch(conn, query)
    ]


def stage_entries(conn: Connection, *where: ColumnElement, limit=None) -> list[dict]:
    query = (
        select(stage_change, deal.c.name.label("deal_name"))
        .select_from(stage_change.join(deal, stage_change.c.deal_id == deal.c.id))
        # The entry for a newly added deal is only for the funnel.
        .where(stage_change.c.from_stage.is_not(None), *where)
        .order_by(stage_change.c.changed_at.desc(), stage_change.c.id.desc())
        .limit(limit)
    )
    return [{**row, "kind": "stage"} for row in fetch(conn, query)]


def when(entry: dict) -> datetime:
    return entry["happened_at"] if entry["kind"] == "activity" else entry["changed_at"]


def newest_first(entries: list[dict]) -> list[dict]:
    return sorted(entries, key=lambda entry: (when(entry), entry["id"]), reverse=True)


@router.get("/contacts/{contact_id}/timeline", response_model=list[TimelineEntry])
def contact_timeline(contact_id: int, db: Db, today: Today):
    """The contact's own activities, and those of the deals they are main contact of."""
    with db.begin() as conn:
        find(conn, contact, contact_id, "Contact")
        theirs = select(deal.c.id).where(deal.c.contact_id == contact_id)
        return newest_first(
            activity_entries(
                conn,
                today,
                or_(activity.c.contact_id == contact_id, activity.c.deal_id.in_(theirs)),
            )
            + stage_entries(conn, stage_change.c.deal_id.in_(theirs))
        )


@router.get("/deals/{deal_id}/timeline", response_model=list[TimelineEntry])
def deal_timeline(deal_id: int, db: Db, today: Today):
    with db.begin() as conn:
        find(conn, deal, deal_id, "Deal")
        return newest_first(
            activity_entries(conn, today, activity.c.deal_id == deal_id)
            + stage_entries(conn, stage_change.c.deal_id == deal_id)
        )


def _check_links(conn: Connection, body: ActivityIn) -> None:
    check_link(conn, contact, body.contact_id, "Contact")
    check_link(conn, deal, body.deal_id, "Deal")


@router.post("/activities", status_code=201, response_model=Activity)
def add_activity(body: ActivityIn, db: Db):
    with db.begin() as conn:
        _check_links(conn, body)
        new_id = conn.execute(insert(activity).values(**body.model_dump())).inserted_primary_key[0]
        return find(conn, activity, new_id, "Activity")


@router.put("/activities/{activity_id}", response_model=Activity)
def edit_activity(activity_id: int, body: ActivityIn, db: Db):
    with db.begin() as conn:
        find(conn, activity, activity_id, "Activity")
        _check_links(conn, body)
        conn.execute(
            update(activity).where(activity.c.id == activity_id).values(**body.model_dump())
        )
        return find(conn, activity, activity_id, "Activity")


@router.delete("/activities/{activity_id}", status_code=204)
def delete_activity(activity_id: int, db: Db) -> None:
    with db.begin() as conn:
        find(conn, activity, activity_id, "Activity")
        conn.execute(delete(activity).where(activity.c.id == activity_id))
