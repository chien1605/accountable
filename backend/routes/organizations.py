from fastapi import APIRouter
from sqlalchemy import func, insert, select, update

from backend import deletes, rules
from backend.database import contact, deal, organization
from backend.routes import Db, Today, fetch, find
from backend.routes.contacts import contact_rows
from backend.routes.deals import deal_rows
from backend.schemas import (
    Impact,
    Organization,
    OrganizationDetail,
    OrganizationIn,
    OrganizationRow,
)

router = APIRouter(prefix="/organizations", tags=["organizations"])


def _counts(conn, column, *where) -> dict[int, int]:
    query = select(column, func.count()).where(*where).group_by(column)
    return dict(conn.execute(query).all())


@router.get("", response_model=list[OrganizationRow])
def list_organizations(db: Db):
    with db.begin() as conn:
        contacts = _counts(conn, contact.c.organization_id)
        open_deals = _counts(conn, deal.c.organization_id, deal.c.stage.in_(rules.OPEN_STAGES))
        return [
            {
                **row,
                "contact_count": contacts.get(row["id"], 0),
                "open_deal_count": open_deals.get(row["id"], 0),
            }
            for row in fetch(conn, select(organization).order_by(organization.c.name))
        ]


@router.post("", status_code=201, response_model=Organization)
def add_organization(body: OrganizationIn, db: Db):
    with db.begin() as conn:
        new_id = conn.execute(insert(organization).values(**body.model_dump())).inserted_primary_key[0]
        return find(conn, organization, new_id, "Organization")


@router.get("/{organization_id}", response_model=OrganizationDetail)
def read_organization(organization_id: int, db: Db, today: Today):
    with db.begin() as conn:
        return {
            **find(conn, organization, organization_id, "Organization"),
            "contacts": contact_rows(conn, contact.c.organization_id == organization_id),
            "deals": deal_rows(conn, today, deal.c.organization_id == organization_id),
        }


@router.put("/{organization_id}", response_model=Organization)
def edit_organization(organization_id: int, body: OrganizationIn, db: Db):
    with db.begin() as conn:
        find(conn, organization, organization_id, "Organization")
        conn.execute(
            update(organization)
            .where(organization.c.id == organization_id)
            .values(**body.model_dump())
        )
        return find(conn, organization, organization_id, "Organization")


@router.get("/{organization_id}/delete-impact", response_model=Impact)
def delete_impact(organization_id: int, db: Db):
    with db.begin() as conn:
        find(conn, organization, organization_id, "Organization")
        return deletes.organization_impact(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, db: Db) -> None:
    with db.begin() as conn:
        find(conn, organization, organization_id, "Organization")
        deletes.delete_organization(conn, organization_id)
