from datetime import date, datetime

from fastapi import APIRouter
from sqlalchemy import ColumnElement, Connection, insert, select, update

from backend import deletes, rules
from backend.database import contact, deal, organization, stage_change
from backend.routes import Db, Now, Today, check_link, fetch, find
from backend.schemas import Deal, DealIn, Impact, MoveIn

router = APIRouter(prefix="/deals", tags=["deals"])


def deal_rows(conn: Connection, today: date, *where: ColumnElement) -> list[dict]:
    """Deals with the names they are linked to, in the order of their columns."""
    query = (
        select(
            deal,
            organization.c.name.label("organization_name"),
            contact.c.name.label("contact_name"),
        )
        .select_from(
            deal.join(organization, deal.c.organization_id == organization.c.id).outerjoin(
                contact, deal.c.contact_id == contact.c.id
            )
        )
        .where(*where)
        .order_by(deal.c.position, deal.c.id)
    )
    return [
        {**row, "late": rules.is_late(row["stage"], row["close_date"], today)}
        for row in fetch(conn, query)
    ]


def one_deal(conn: Connection, today: date, deal_id: int) -> dict:
    find(conn, deal, deal_id, "Deal")
    return deal_rows(conn, today, deal.c.id == deal_id)[0]


def place(conn: Connection, deal_id: int, stage: str, index: int | None = None) -> None:
    """Puts a deal at this place in its column and numbers the column again.

    Without an index, or past the end, the deal goes to the bottom.
    """
    column = list(
        conn.scalars(
            select(deal.c.id)
            .where(deal.c.stage == stage, deal.c.id != deal_id)
            .order_by(deal.c.position, deal.c.id)
        )
    )
    column.insert(len(column) if index is None else index, deal_id)
    for position, one in enumerate(column):
        conn.execute(update(deal).where(deal.c.id == one).values(position=position))


def save_deal(
    conn: Connection,
    values: dict,
    now: datetime,
    saved: dict | None = None,
    index: int | None = None,
) -> int:
    """Adds or changes a deal, with everything that follows from it.

    `saved` is the deal as stored, or None for a new one. `index` is where in the column
    a card was dropped.
    """
    check_link(conn, organization, values["organization_id"], "Organization")
    check_link(conn, contact, values["contact_id"], "Contact")
    values["probability"], values["close_date"] = rules.deal_terms(
        values["stage"], values["probability"], values["close_date"], now.date(), saved
    )
    changes_stage = saved is None or saved["stage"] != values["stage"]

    if saved is None:
        deal_id = conn.execute(insert(deal).values(**values, position=0)).inserted_primary_key[0]
    else:
        deal_id = saved["id"]
        conn.execute(update(deal).where(deal.c.id == deal_id).values(**values))

    if changes_stage:
        conn.execute(
            insert(stage_change).values(
                deal_id=deal_id,
                from_stage=None if saved is None else saved["stage"],
                to_stage=values["stage"],
                changed_at=now,
            )
        )
    if changes_stage or index is not None:
        place(conn, deal_id, values["stage"], index)
    if rules.is_win(values["stage"], saved) and values["contact_id"] is not None:
        conn.execute(
            update(contact).where(contact.c.id == values["contact_id"]).values(status="customer")
        )
    return deal_id


@router.get("", response_model=list[Deal])
def list_deals(db: Db, today: Today):
    with db.begin() as conn:
        return sorted(deal_rows(conn, today), key=lambda row: row["name"].lower())


@router.post("", status_code=201, response_model=Deal)
def add_deal(body: DealIn, db: Db, now: Now):
    with db.begin() as conn:
        deal_id = save_deal(conn, body.model_dump(), now)
        return one_deal(conn, now.date(), deal_id)


@router.get("/{deal_id}", response_model=Deal)
def read_deal(deal_id: int, db: Db, today: Today):
    with db.begin() as conn:
        return one_deal(conn, today, deal_id)


@router.put("/{deal_id}", response_model=Deal)
def edit_deal(deal_id: int, body: DealIn, db: Db, now: Now):
    with db.begin() as conn:
        save_deal(conn, body.model_dump(), now, saved=find(conn, deal, deal_id, "Deal"))
        return one_deal(conn, now.date(), deal_id)


@router.post("/{deal_id}/move", response_model=Deal)
def move_deal(deal_id: int, body: MoveIn, db: Db, now: Now):
    """A card dropped on the board."""
    with db.begin() as conn:
        saved = find(conn, deal, deal_id, "Deal")
        # With nothing sent for these two, they change only if the stage does.
        values = {key: saved[key] for key in DealIn.model_fields} | {
            "stage": body.stage,
            "probability": None,
            "close_date": None,
        }
        save_deal(conn, values, now, saved=saved, index=body.position)
        return one_deal(conn, now.date(), deal_id)


@router.get("/{deal_id}/delete-impact", response_model=Impact)
def delete_impact(deal_id: int, db: Db):
    with db.begin() as conn:
        find(conn, deal, deal_id, "Deal")
        return deletes.deal_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, db: Db) -> None:
    with db.begin() as conn:
        find(conn, deal, deal_id, "Deal")
        deletes.delete_deal(conn, deal_id)
