from fastapi import APIRouter
from sqlalchemy import ColumnElement, Connection, insert, select, update

from backend import deletes
from backend.database import contact, deal, organization
from backend.routes import Db, Today, check_link, fetch, find
from backend.routes.deals import deal_rows
from backend.schemas import Contact, ContactDetail, ContactIn, Impact

router = APIRouter(prefix="/contacts", tags=["contacts"])


def contact_rows(conn: Connection, *where: ColumnElement) -> list[dict]:
    """Contacts with the name of their organization."""
    query = (
        select(contact, organization.c.name.label("organization_name"))
        .select_from(contact.outerjoin(organization, contact.c.organization_id == organization.c.id))
        .where(*where)
        .order_by(contact.c.name)
    )
    return fetch(conn, query)


def one_contact(conn: Connection, contact_id: int) -> dict:
    find(conn, contact, contact_id, "Contact")
    return contact_rows(conn, contact.c.id == contact_id)[0]


@router.get("", response_model=list[Contact])
def list_contacts(db: Db):
    with db.begin() as conn:
        return contact_rows(conn)


@router.post("", status_code=201, response_model=Contact)
def add_contact(body: ContactIn, db: Db):
    with db.begin() as conn:
        check_link(conn, organization, body.organization_id, "Organization")
        new_id = conn.execute(insert(contact).values(**body.model_dump())).inserted_primary_key[0]
        return one_contact(conn, new_id)


@router.get("/{contact_id}", response_model=ContactDetail)
def read_contact(contact_id: int, db: Db, today: Today):
    with db.begin() as conn:
        return {
            **one_contact(conn, contact_id),
            "deals": deal_rows(conn, today, deal.c.contact_id == contact_id),
        }


@router.put("/{contact_id}", response_model=Contact)
def edit_contact(contact_id: int, body: ContactIn, db: Db):
    with db.begin() as conn:
        find(conn, contact, contact_id, "Contact")
        check_link(conn, organization, body.organization_id, "Organization")
        conn.execute(update(contact).where(contact.c.id == contact_id).values(**body.model_dump()))
        return one_contact(conn, contact_id)


@router.get("/{contact_id}/delete-impact", response_model=Impact)
def delete_impact(contact_id: int, db: Db):
    with db.begin() as conn:
        find(conn, contact, contact_id, "Contact")
        return deletes.contact_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, db: Db) -> None:
    with db.begin() as conn:
        find(conn, contact, contact_id, "Contact")
        deletes.delete_contact(conn, contact_id)
