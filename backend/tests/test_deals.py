"""Deal rules D1 to D7."""

from datetime import date, timedelta

import pytest

from backend import rules
from backend.database import stage_change
from backend.tests.conftest import add, get, rows

TODAY = date(2026, 6, 15)
OLD_DATE = date(2026, 9, 1)


def saved(stage, probability=None, close_date=OLD_DATE):
    if probability is None:
        probability = rules.USUAL_PROBABILITY[stage]
    return {"stage": stage, "probability": probability, "close_date": close_date}


def test_a_new_deal_defaults_to_10_percent_and_30_days_out():
    assert rules.deal_terms("New", None, None, TODAY) == (10, TODAY + timedelta(days=30))


@pytest.mark.parametrize(
    ("stage", "probability"),
    [("New", 10), ("Qualified", 25), ("Proposal", 50), ("Negotiation", 75), ("Won", 100), ("Lost", 0)],
)
def test_each_stage_has_its_usual_probability(stage, probability):
    assert rules.deal_terms(stage, None, None, TODAY, saved("New", 33))[0] == (
        33 if stage == "New" else probability
    )
    assert rules.deal_terms(stage, None, None, TODAY)[0] == probability


def test_a_probability_set_by_hand_survives_while_the_stage_is_the_same():
    assert rules.deal_terms("Proposal", None, None, TODAY, saved("Proposal", 65)) == (65, OLD_DATE)


def test_a_probability_set_by_hand_is_replaced_on_a_change_of_stage():
    assert rules.deal_terms("Negotiation", None, None, TODAY, saved("Proposal", 65))[0] == 75


def test_a_probability_sent_with_a_new_stage_is_kept():
    assert rules.deal_terms("Negotiation", 90, None, TODAY, saved("Proposal"))[0] == 90


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closing_a_deal_sets_the_close_date_to_today(stage):
    assert rules.deal_terms(stage, None, None, TODAY, saved("Proposal"))[1] == TODAY


def test_adding_a_deal_as_won_closes_it_today():
    assert rules.deal_terms("Won", None, None, TODAY) == (100, TODAY)


def test_the_close_date_of_a_closed_deal_can_be_edited():
    assert rules.deal_terms("Won", None, date(2026, 6, 1), TODAY, saved("Won"))[1] == date(2026, 6, 1)


def test_reopening_keeps_the_close_date():
    assert rules.deal_terms("Proposal", None, None, TODAY, saved("Won", close_date=TODAY))[1] == TODAY


@pytest.mark.parametrize(
    ("stage", "before", "expected"),
    [
        ("Won", None, True),
        ("Won", "Negotiation", True),
        ("Won", "Lost", True),
        ("Won", "Won", False),
        ("Lost", "Won", False),
        ("Proposal", "Won", False),
    ],
)
def test_becoming_won(stage, before, expected):
    assert rules.is_win(stage, saved(before) if before else None) is expected


def test_late_means_open_with_a_close_date_before_today():
    yesterday = TODAY - timedelta(days=1)

    assert rules.is_late("Proposal", yesterday, TODAY)
    assert not rules.is_late("Proposal", TODAY, TODAY)
    assert not rules.is_late("Won", yesterday, TODAY)
    assert not rules.is_late("Lost", yesterday, TODAY)


# The same rules, through the API.


@pytest.fixture
def sale(client):
    """A deal in New with a main contact who is a lead."""
    add(client, "organizations", name="Acme")
    add(client, "contacts", name="Ada", status="lead", organization_id=1)
    body = {"name": "Sale", "organization_id": 1, "contact_id": 1, "value": 1000}
    add(client, "deals", **body)

    def save(**changes):
        current = get(client, "deals/1")
        sent = {key: current[key] for key in body} | {"stage": current["stage"]} | changes
        response = client.put("/api/deals/1", json=sent)
        assert response.status_code == 200, response.text
        return response.json()

    return save


def history(database):
    return [(c["from_stage"], c["to_stage"]) for c in rows(database, stage_change)]


def test_each_change_of_stage_adds_one_history_entry(database, sale):
    sale(stage="Proposal")
    sale(stage="Proposal", name="Renamed")
    sale()
    sale(stage="Won")

    assert history(database) == [(None, "New"), ("New", "Proposal"), ("Proposal", "Won")]


def test_a_probability_set_by_hand_survives_other_edits(sale):
    assert sale(stage="Proposal")["probability"] == 50
    assert sale(probability=65)["probability"] == 65
    assert sale(name="Renamed")["probability"] == 65
    assert sale(stage="Negotiation")["probability"] == 75
    assert sale(stage="Proposal", probability=20)["probability"] == 20


def test_closing_and_reopening_a_deal(sale, clock, today):
    later = today + timedelta(days=5)
    clock[0] += timedelta(days=5)

    assert sale(stage="Won")["close_date"] == later.isoformat()
    assert sale(close_date="2026-06-01")["close_date"] == "2026-06-01"
    reopened = sale(stage="Proposal")
    assert reopened["close_date"] == "2026-06-01"
    assert reopened["late"] is True
    assert sale(stage="Lost")["close_date"] == later.isoformat()


def test_winning_by_edit_makes_the_main_contact_a_customer(client, sale):
    sale(stage="Won")
    assert get(client, "contacts/1")["status"] == "customer"

    sale(stage="Proposal")
    assert get(client, "contacts/1")["status"] == "customer"


def test_adding_a_won_deal_makes_the_main_contact_a_customer(client):
    add(client, "organizations", name="Acme")
    add(client, "contacts", name="Ada", status="qualified")

    added = add(client, "deals", name="Sale", organization_id=1, contact_id=1, value=1, stage="Won")

    assert (added["probability"], added["close_date"]) == (100, "2026-06-15")
    assert get(client, "contacts/1")["status"] == "customer"


def test_winning_a_deal_without_a_contact(client):
    add(client, "organizations", name="Acme")

    added = add(client, "deals", name="Sale", organization_id=1, value=1, stage="Won")

    assert added["contact_id"] is None
