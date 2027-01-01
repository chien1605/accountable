"""Timelines and follow-ups."""

from datetime import timedelta

import pytest

from backend.tests.conftest import add, get


@pytest.fixture
def records(client):
    """Ada is main contact of the first deal, Grace of the second."""
    add(client, "organizations", name="Acme")
    add(client, "contacts", name="Ada", status="lead", organization_id=1)
    add(client, "contacts", name="Grace", status="lead", organization_id=1)
    add(client, "deals", name="Pumps", organization_id=1, contact_id=1, value=100)
    add(client, "deals", name="Valves", organization_id=1, contact_id=2, value=100)


def log(client, description, happened_at, **body):
    return add(
        client,
        "activities",
        type="note",
        description=description,
        happened_at=happened_at,
        **body,
    )


def labels(entries):
    return [
        entry["description"]
        if entry["kind"] == "activity"
        else f"{entry['from_stage']} to {entry['to_stage']}"
        for entry in entries
    ]


def move(client, deal_id, stage):
    deal = get(client, f"deals/{deal_id}")
    body = {key: deal[key] for key in ("name", "organization_id", "contact_id", "value")}
    assert client.put(f"/api/deals/{deal_id}", json={**body, "stage": stage}).status_code == 200


def test_newest_first_including_entries_from_the_same_day(client, records, clock):
    log(client, "morning", "2026-06-15T08:00:00", deal_id=1)
    log(client, "last week", "2026-06-08T17:00:00", deal_id=1)
    log(client, "afternoon", "2026-06-15T15:00:00", deal_id=1)
    move(client, 1, "Qualified")  # At noon.

    assert labels(get(client, "deals/1/timeline")) == [
        "afternoon",
        "New to Qualified",
        "morning",
        "last week",
    ]


def test_adding_a_deal_leaves_no_entry(client, records):
    assert get(client, "deals/1/timeline") == []


def test_a_contacts_timeline_includes_their_deals_labelled(client, records):
    log(client, "their own", "2026-06-10T09:00:00", contact_id=1)
    log(client, "on pumps", "2026-06-11T09:00:00", deal_id=1)
    log(client, "on valves", "2026-06-12T09:00:00", deal_id=2)
    move(client, 1, "Proposal")

    entries = get(client, "contacts/1/timeline")

    assert labels(entries) == ["New to Proposal", "on pumps", "their own"]
    assert [entry["deal_name"] for entry in entries] == ["Pumps", "Pumps", None]


def test_a_change_of_main_contact_moves_the_history(client, records):
    log(client, "on pumps", "2026-06-11T09:00:00", deal_id=1)

    body = {"name": "Pumps", "organization_id": 1, "contact_id": 2, "value": 100}
    client.put("/api/deals/1", json=body)

    assert labels(get(client, "contacts/1/timeline")) == []
    assert labels(get(client, "contacts/2/timeline")) == ["on pumps"]


@pytest.mark.parametrize(
    ("days", "done", "overdue"),
    [(-1, False, True), (-1, True, False), (0, False, False), (14, False, False)],
)
def test_overdue_means_not_done_and_before_today(client, records, today, days, done, overdue):
    due = (today + timedelta(days=days)).isoformat()
    log(client, "call", "2026-06-01T09:00:00", deal_id=1, follow_up_date=due, done=done)

    assert get(client, "deals/1/timeline")[0]["overdue"] is overdue
