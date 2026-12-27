from collections import Counter
from datetime import date

import pytest

from backend import rules, seed
from backend.database import Database, activity, contact, deal, organization, stage_change
from backend.tests.conftest import rows

# 1 January, 1 March, 29 February, the 31st of a month, and an ordinary day.
LOADED_ON = [
    date(2027, 1, 1),
    date(2027, 3, 1),
    date(2028, 2, 29),
    date(2027, 1, 31),
    date(2026, 12, 31),
    date(2026, 6, 15),
]


@pytest.fixture(scope="module", params=LOADED_ON, ids=str)
def data(request, tmp_path_factory):
    today = request.param
    database = Database(tmp_path_factory.mktemp("seed") / "seed.db")
    database.prepare(today)
    tables = (organization, contact, deal, activity, stage_change)
    found = {table.name: rows(database, table) for table in tables}
    database.engine.dispose()
    return {"today": today, **found}


def test_about_the_right_number_of_records(data):
    assert len(data["organization"]) == 12
    assert len(data["contact"]) == 30
    assert 40 <= len(data["deal"]) <= 45


def test_every_stage_and_contact_status_is_used(data):
    assert {d["stage"] for d in data["deal"]} == set(rules.STAGES)
    assert {c["status"] for c in data["contact"]} == {"lead", "qualified", "customer"}


def test_there_are_late_deals(data):
    late = [d for d in data["deal"] if rules.is_late(d["stage"], d["close_date"], data["today"])]

    assert 1 <= len(late) <= 5


def test_won_and_lost_deals_are_in_the_past_and_fill_every_month(data):
    closed = [d for d in data["deal"] if not rules.is_open(d["stage"])]
    assert all(d["close_date"] <= data["today"] for d in closed)

    months = rules.monthly_won(data["deal"], data["today"])
    assert all(month["count"] > 0 for month in months)


def test_there_are_overdue_and_upcoming_follow_ups(data):
    today = data["today"]
    dates = [(a["follow_up_date"], a["done"]) for a in data["activity"]]

    assert any(rules.is_overdue(due, done, today) for due, done in dates)
    assert any(rules.is_upcoming(due, done, today) for due, done in dates)


def test_each_history_is_in_date_order_and_ends_at_the_current_stage(data):
    for one in data["deal"]:
        history = [c for c in data["stage_change"] if c["deal_id"] == one["id"]]
        times = [c["changed_at"] for c in history]

        assert times == sorted(times) and len(set(times)) == len(times), one["name"]
        assert [c["from_stage"] for c in history] == [None] + [c["to_stage"] for c in history[:-1]]
        assert history[-1]["to_stage"] == one["stage"], one["name"]


def test_nothing_happened_later_than_today(data):
    moments = [c["changed_at"] for c in data["stage_change"]]
    moments += [a["happened_at"] for a in data["activity"]]

    assert max(moments).date() <= data["today"]


def test_links_are_consistent(data):
    contacts = {c["id"]: c for c in data["contact"]}
    deal_ids = {d["id"] for d in data["deal"]}

    for one in data["deal"]:
        if one["contact_id"] is not None:
            person = contacts[one["contact_id"]]
            assert person["organization_id"] == one["organization_id"], one["name"]
            if one["stage"] == "Won":
                assert person["status"] == "customer", person["name"]
    for one in data["activity"]:
        assert (one["contact_id"] is None) != (one["deal_id"] is None)
        assert one["contact_id"] in contacts or one["deal_id"] in deal_ids


def test_cards_are_numbered_down_each_column(data):
    for stage, count in Counter(d["stage"] for d in data["deal"]).items():
        positions = sorted(d["position"] for d in data["deal"] if d["stage"] == stage)
        assert positions == list(range(count))


def test_the_data_is_the_same_every_time(tmp_path):
    def load(name):
        database = Database(tmp_path / name)
        database.prepare(date(2026, 6, 15))
        found = [rows(database, table) for table in (deal, activity, stage_change)]
        database.engine.dispose()
        return found

    assert load("one.db") == load("two.db")
    assert seed.day_of_month(date(2027, 3, 31), 1, 31) == date(2027, 2, 28)
