"""What a delete removes, and the counts shown before it.

Each delete runs inside the caller's transaction, so it happens completely or not at all.
"""

from sqlalchemy import ColumnElement, Connection, Table, delete, func, select, update

from backend.database import activity, contact, deal, organization, stage_change


def _count(conn: Connection, table: Table, where: ColumnElement) -> int:
    return conn.scalar(select(func.count()).select_from(table).where(where))


def _deals_of(organization_id: int):
    return select(deal.c.id).where(deal.c.organization_id == organization_id)


def organization_impact(conn: Connection, organization_id: int) -> dict:
    return {
        "deleted": {
            "deals": _count(conn, deal, deal.c.organization_id == organization_id),
            "activities": _count(conn, activity, activity.c.deal_id.in_(_deals_of(organization_id))),
        },
        "kept": {
            "contacts": _count(conn, contact, contact.c.organization_id == organization_id),
        },
    }


def delete_organization(conn: Connection, organization_id: int) -> None:
    for deal_id in conn.scalars(_deals_of(organization_id)).all():
        delete_deal(conn, deal_id)
    conn.execute(
        update(contact)
        .where(contact.c.organization_id == organization_id)
        .values(organization_id=None)
    )
    conn.execute(delete(organization).where(organization.c.id == organization_id))


def contact_impact(conn: Connection, contact_id: int) -> dict:
    return {
        "deleted": {"activities": _count(conn, activity, activity.c.contact_id == contact_id)},
        "kept": {"deals": _count(conn, deal, deal.c.contact_id == contact_id)},
    }


def delete_contact(conn: Connection, contact_id: int) -> None:
    conn.execute(delete(activity).where(activity.c.contact_id == contact_id))
    conn.execute(update(deal).where(deal.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(delete(contact).where(contact.c.id == contact_id))


def deal_impact(conn: Connection, deal_id: int) -> dict:
    return {
        "deleted": {"activities": _count(conn, activity, activity.c.deal_id == deal_id)},
        "kept": {},
    }


def delete_deal(conn: Connection, deal_id: int) -> None:
    conn.execute(delete(activity).where(activity.c.deal_id == deal_id))
    conn.execute(delete(stage_change).where(stage_change.c.deal_id == deal_id))
    conn.execute(delete(deal).where(deal.c.id == deal_id))
