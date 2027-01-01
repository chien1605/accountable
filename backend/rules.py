"""Deal rules, late and overdue, and the dashboard's funnel and monthly figures.

Everything here takes "today" as a value, so results do not depend on the day it runs.
"""

from collections.abc import Iterable, Mapping
from datetime import date, timedelta
from typing import Any, TypedDict

STAGES = ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost")
OPEN_STAGES = STAGES[:4]
FUNNEL_STAGES = STAGES[:5]
USUAL_PROBABILITY = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}
NEW_DEAL_CLOSES_IN = timedelta(days=30)
UPCOMING = timedelta(days=14)

Row = Mapping[str, Any]


class MonthWon(TypedDict):
    month: str
    revenue: int
    count: int


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date, today: date) -> bool:
    return is_open(stage) and close_date < today


def is_overdue(follow_up_date: date | None, done: bool, today: date) -> bool:
    return follow_up_date is not None and not done and follow_up_date < today


def is_upcoming(follow_up_date: date | None, done: bool, today: date) -> bool:
    return follow_up_date is not None and not done and today <= follow_up_date <= today + UPCOMING


def deal_terms(
    stage: str,
    probability: int | None,
    close_date: date | None,
    today: date,
    saved: Row | None = None,
) -> tuple[int, date]:
    """The probability and close date to save for a new or changed deal.

    `saved` is the deal as stored, or None for a new one. A value that was sent is kept;
    the usual ones apply only when none is sent.
    """
    changes_stage = saved is None or stage != saved["stage"]
    if probability is None:
        probability = USUAL_PROBABILITY[stage] if changes_stage else saved["probability"]
    if close_date is None:
        if changes_stage and not is_open(stage):
            close_date = today
        elif saved is None:
            close_date = today + NEW_DEAL_CLOSES_IN
        else:
            close_date = saved["close_date"]
    return probability, close_date


def is_win(stage: str, saved: Row | None) -> bool:
    """Whether saving the deal at this stage is the moment it becomes Won."""
    return stage == "Won" and (saved is None or saved["stage"] != "Won")


def total_value(deals: Iterable[Row]) -> int:
    return sum(deal["value"] for deal in deals)


def expected_revenue(deals: Iterable[Row]) -> float:
    return sum(deal["value"] * deal["probability"] for deal in deals) / 100


def last_twelve_months(today: date) -> list[str]:
    """This month and the 11 before it, oldest first, as YYYY-MM."""
    this_month = today.year * 12 + today.month - 1
    return [f"{m // 12:04d}-{m % 12 + 1:02d}" for m in range(this_month - 11, this_month + 1)]


def monthly_won(deals: Iterable[Row], today: date) -> list[MonthWon]:
    """Revenue and deals won in each month, by close date. Empty months are zero."""
    months: dict[str, MonthWon] = {
        month: {"month": month, "revenue": 0, "count": 0} for month in last_twelve_months(today)
    }
    for deal in deals:
        month = months.get(f"{deal['close_date']:%Y-%m}")
        if month and deal["stage"] == "Won":
            month["revenue"] += deal["value"]
            month["count"] += 1
    return list(months.values())


def funnel(deals: Iterable[Row], changes: Iterable[Row]) -> list[dict]:
    """A deal counts at every stage up to the furthest one it has ever reached."""
    rank = {stage: i for i, stage in enumerate(FUNNEL_STAGES)}
    deals = list(deals)
    # Lost is not a step in the funnel, so a deal that only ever was Lost counts as New.
    furthest = {deal["id"]: rank.get(deal["stage"], 0) for deal in deals}
    for change in changes:
        for stage in (change["from_stage"], change["to_stage"]):
            if stage in rank and change["deal_id"] in furthest:
                furthest[change["deal_id"]] = max(furthest[change["deal_id"]], rank[stage])

    result = []
    for stage in FUNNEL_STAGES:
        reached = [deal for deal in deals if furthest[deal["id"]] >= rank[stage]]
        result.append({"stage": stage, "count": len(reached), "value": total_value(reached)})
    return result
