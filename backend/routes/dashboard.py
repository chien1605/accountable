"""Everything the dashboard shows, worked out from the records as they are now."""

from fastapi import APIRouter
from sqlalchemy import select

from backend import rules
from backend.database import activity, stage_change
from backend.routes import Db, Today, fetch
from backend.routes.activities import activity_entries, newest_first, stage_entries
from backend.routes.contacts import contact_rows
from backend.routes.deals import deal_rows
from backend.schemas import Dashboard

router = APIRouter(tags=["dashboard"])

RECENT = 10


@router.get("/dashboard", response_model=Dashboard)
def dashboard(db: Db, today: Today):
    with db.begin() as conn:
        deals = deal_rows(conn, today)
        contacts = {row["id"]: row for row in contact_rows(conn)}
        changes = fetch(conn, select(stage_change))
        dated = activity_entries(
            conn,
            today,
            activity.c.done.is_(False),
            activity.c.follow_up_date <= today + rules.UPCOMING,
        )
        latest = newest_first(
            activity_entries(conn, today, limit=RECENT) + stage_entries(conn, limit=RECENT)
        )[:RECENT]

    by_id = {row["id"]: row for row in deals}
    open_deals = [row for row in deals if rules.is_open(row["stage"])]
    monthly = rules.monthly_won(deals, today)

    def follow_up(entry: dict) -> dict:
        if entry["deal_id"]:
            deal = by_id[entry["deal_id"]]
            who = deal["contact_name"] or deal["organization_name"]
            return {**entry, "who": who, "about": deal["name"]}
        person = contacts[entry["contact_id"]]
        return {**entry, "who": person["name"], "about": person["organization_name"]}

    def about(entry: dict) -> str:
        return entry["deal_name"] or contacts[entry["contact_id"]]["name"]

    stages = []
    for stage in rules.OPEN_STAGES:
        there = [row for row in open_deals if row["stage"] == stage]
        stages.append(
            {
                "stage": stage,
                "count": len(there),
                "value": rules.total_value(there),
                "expected": rules.expected_revenue(there),
            }
        )

    return {
        "today": today,
        "open_count": len(open_deals),
        "open_value": rules.total_value(open_deals),
        "expected_revenue": rules.expected_revenue(open_deals),
        "won_this_month": monthly[-1]["revenue"],
        "won_last_month": monthly[-2]["revenue"],
        "monthly": monthly,
        "stages": stages,
        "funnel": rules.funnel(deals, changes),
        "follow_ups": [
            follow_up(entry)
            for entry in sorted(dated, key=lambda e: (e["follow_up_date"], e["id"]))
        ],
        "recent": [{**entry, "about": about(entry)} for entry in latest],
    }
