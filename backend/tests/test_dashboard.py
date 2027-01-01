from datetime import date, timedelta

import pytest

from backend import rules
from backend.tests.conftest import add, get

TODAY = date(2026, 6, 15)


def deal(id, stage, value, close_date=TODAY, probability=None):
    if probability is None:
        probability = rules.USUAL_PROBABILITY[stage]
    return {"id": id, "stage": stage, "value": value, "close_date": close_date, "probability": probability}


def changes(deal_id, *stages):
    return [
        {"deal_id": deal_id, "from_stage": before, "to_stage": after}
        for before, after in zip((None, *stages), stages)
    ]


def test_twelve_months_by_close_date_with_empty_months_as_zero():
    months = rules.monthly_won(
        [
            deal(1, "Won", 1000, date(2026, 6, 1)),
            deal(2, "Won", 2000, date(2026, 6, 30)),
            deal(3, "Won", 500, date(2025, 7, 1)),
            deal(4, "Won", 9999, date(2025, 6, 30)),
            deal(5, "Lost", 7777, date(2026, 6, 1)),
        ],
        TODAY,
    )

    assert [m["month"] for m in months] == [
        "2025-07",
        "2025-08",
        "2025-09",
        "2025-10",
        "2025-11",
        "2025-12",
        "2026-01",
        "2026-02",
        "2026-03",
        "2026-04",
        "2026-05",
        "2026-06",
    ]
    assert months[0] == {"month": "2025-07", "revenue": 500, "count": 1}
    assert months[1] == {"month": "2025-08", "revenue": 0, "count": 0}
    assert months[-1] == {"month": "2026-06", "revenue": 3000, "count": 2}


def test_expected_revenue_is_value_times_probability():
    deals = [deal(1, "Proposal", 10_000), deal(2, "New", 12_345, probability=25)]

    assert rules.expected_revenue(deals) == 5000 + 3086.25


def test_the_funnel_counts_the_furthest_stage_each_deal_reached():
    deals = [
        deal(1, "New", 1),
        deal(2, "Lost", 10),
        deal(3, "Qualified", 100),
        deal(4, "Proposal", 1000),
        deal(5, "Lost", 10_000),
        deal(6, "Won", 100_000),
    ]
    history = [
        *changes(1, "New"),
        *changes(2, "New", "Qualified", "Proposal", "Lost"),
        # Reached Negotiation, then moved back.
        *changes(3, "New", "Negotiation", "Qualified"),
        # Added straight at Proposal, so it also counts at New and Qualified.
        *changes(4, "Proposal"),
        # Added as Lost.
        *changes(5, "Lost"),
        *changes(6, "Won"),
    ]

    result = rules.funnel(deals, history)

    assert result == [
        {"stage": "New", "count": 6, "value": 111_111},
        {"stage": "Qualified", "count": 4, "value": 101_110},
        {"stage": "Proposal", "count": 4, "value": 101_110},
        {"stage": "Negotiation", "count": 2, "value": 100_100},
        {"stage": "Won", "count": 1, "value": 100_000},
    ]


@pytest.fixture
def records(client, today):
    """One contact, and four deals: two open, one won this month and one last month."""
    add(client, "organizations", name="Acme")
    add(client, "contacts", name="Ada", status="lead", organization_id=1)
    for name, stage, value, close_date in [
        ("Pumps", "New", 1000, None),
        ("Valves", "Proposal", 3000, None),
        ("Pipes", "Won", 500, today),
        ("Tanks", "Won", 200, today.replace(month=today.month - 1)),
    ]:
        add(
            client,
            "deals",
            name=name,
            organization_id=1,
            contact_id=1,
            stage=stage,
            value=value,
            close_date=close_date and close_date.isoformat(),
        )


def follow_up(client, today, days, description, **body):
    return add(
        client,
        "activities",
        type="call",
        description=description,
        happened_at="2026-06-01T09:00:00",
        follow_up_date=(today + timedelta(days=days)).isoformat(),
        **(body or {"deal_id": 1}),
    )


def test_the_figures(client, records):
    figures = get(client, "dashboard")

    assert figures["open_count"] == 2
    assert figures["open_value"] == 4000
    assert figures["expected_revenue"] == 100 + 1500
    assert figures["won_this_month"] == 500
    assert figures["won_last_month"] == 200
    assert figures["monthly"][-1] == {"month": "2026-06", "revenue": 500, "count": 1}
    assert figures["stages"] == [
        {"stage": "New", "count": 1, "value": 1000, "expected": 100},
        {"stage": "Qualified", "count": 0, "value": 0, "expected": 0},
        {"stage": "Proposal", "count": 1, "value": 3000, "expected": 1500},
        {"stage": "Negotiation", "count": 0, "value": 0, "expected": 0},
    ]
    assert [step["value"] for step in figures["funnel"]] == [4700, 3700, 3700, 700, 700]


def test_an_empty_app_has_zeros(client):
    figures = get(client, "dashboard")

    assert figures["open_value"] == figures["won_this_month"] == 0
    assert len(figures["monthly"]) == 12
    assert figures["follow_ups"] == figures["recent"] == []


def test_follow_ups_are_overdue_or_due_within_14_days_and_not_done(client, records, today):
    follow_up(client, today, 14, "two weeks")
    follow_up(client, today, 15, "too far off")
    follow_up(client, today, 0, "today")
    follow_up(client, today, -1, "yesterday", contact_id=1)
    done = follow_up(client, today, -2, "done already")
    client.put(f"/api/activities/{done['id']}", json={**done, "done": True})

    listed = get(client, "dashboard")["follow_ups"]

    assert [(f["description"], f["overdue"]) for f in listed] == [
        ("yesterday", True),
        ("today", False),
        ("two weeks", False),
    ]
    assert (listed[0]["who"], listed[0]["about"]) == ("Ada", "Acme")
    assert (listed[1]["who"], listed[1]["about"]) == ("Ada", "Pumps")


def test_a_deal_with_no_main_contact_is_followed_up_with_its_organization(client, records, today):
    add(client, "deals", name="Drains", organization_id=1, value=1)
    follow_up(client, today, 1, "ring", deal_id=5)

    assert get(client, "dashboard")["follow_ups"][0]["who"] == "Acme"


def test_recent_activity_is_the_latest_ten_of_both_kinds(client, records, clock):
    for day in range(1, 13):
        add(
            client,
            "activities",
            type="note",
            description=f"day {day}",
            happened_at=f"2026-06-{day:02d}T09:00:00",
            contact_id=1,
        )
    client.post("/api/deals/1/move", json={"stage": "Qualified", "position": 0})

    recent = get(client, "dashboard")["recent"]

    assert len(recent) == 10
    assert (recent[0]["kind"], recent[0]["to_stage"], recent[0]["about"]) == (
        "stage",
        "Qualified",
        "Pumps",
    )
    assert [entry["description"] for entry in recent[1:]] == [f"day {d}" for d in range(12, 3, -1)]
    assert recent[1]["about"] == "Ada"


def test_figures_change_after_a_win_and_a_new_follow_up(client, records, today):
    client.post("/api/deals/2/move", json={"stage": "Won", "position": 0})
    follow_up(client, today, 2, "send invoice")

    figures = get(client, "dashboard")

    assert (figures["open_value"], figures["expected_revenue"]) == (1000, 100)
    assert figures["won_this_month"] == 3500
    assert [f["description"] for f in figures["follow_ups"]] == ["send invoice"]
