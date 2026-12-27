"""Moving cards on the board."""

import pytest

from backend.database import stage_change
from backend.tests.conftest import add, count, get


@pytest.fixture
def board(client):
    """A, B and C in New, and X in Qualified."""
    add(client, "organizations", name="Acme")
    for name, stage in [("A", "New"), ("B", "New"), ("C", "New"), ("X", "Qualified")]:
        add(client, "deals", name=name, organization_id=1, value=1000, stage=stage)


def column(client, stage) -> list[str]:
    """The names down a column, as the board shows them."""
    deals = [d for d in get(client, "deals") if d["stage"] == stage]
    return [d["name"] for d in sorted(deals, key=lambda d: d["position"])]


def move(client, name, stage, position):
    deal = next(d for d in get(client, "deals") if d["name"] == name)
    response = client.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "position": position})
    assert response.status_code == 200, response.text
    return response.json()


@pytest.mark.parametrize(
    ("position", "expected"),
    [(0, ["X", "A", "B", "C"]), (1, ["A", "X", "B", "C"]), (3, ["A", "B", "C", "X"])],
)
def test_a_card_stays_where_it_is_put(client, board, position, expected):
    move(client, "X", "New", position)

    assert column(client, "New") == expected
    assert column(client, "Qualified") == []


def test_a_card_can_be_put_in_an_empty_column(client, board):
    move(client, "B", "Proposal", 0)

    assert column(client, "Proposal") == ["B"]
    assert column(client, "New") == ["A", "C"]


@pytest.mark.parametrize(
    ("name", "position", "expected"),
    [("C", 0, ["C", "A", "B"]), ("A", 1, ["B", "A", "C"]), ("A", 2, ["B", "C", "A"])],
)
def test_a_card_can_change_place_in_its_column(client, board, name, position, expected):
    move(client, name, "New", position)

    assert column(client, "New") == expected


def test_a_position_past_the_end_goes_to_the_bottom(client, board):
    move(client, "A", "Qualified", 99)

    assert column(client, "Qualified") == ["X", "A"]


def test_new_deals_and_deals_restaged_in_the_form_go_to_the_bottom(client, board):
    move(client, "C", "New", 0)
    add(client, "deals", name="D", organization_id=1, value=1)
    assert column(client, "New") == ["C", "A", "B", "D"]

    x = get(client, "deals/4")
    body = {"name": "X", "organization_id": 1, "value": x["value"], "stage": "New"}
    client.put("/api/deals/4", json=body)

    assert column(client, "New") == ["C", "A", "B", "D", "X"]


def test_an_edit_leaves_the_card_in_its_place(client, board):
    body = {"name": "A2", "organization_id": 1, "value": 5, "stage": "New"}
    client.put("/api/deals/1", json=body)

    assert column(client, "New") == ["A2", "B", "C"]


def test_a_move_within_a_column_keeps_the_probability_and_adds_no_history(client, database, board):
    body = {"name": "A", "organization_id": 1, "value": 1000, "stage": "New", "probability": 33}
    client.put("/api/deals/1", json=body)
    entries = count(database, stage_change)

    moved = move(client, "A", "New", 2)

    assert moved["probability"] == 33
    assert count(database, stage_change) == entries


def test_a_move_to_another_column_changes_the_deal(client, database, board, today):
    add(client, "contacts", name="Ada", status="lead")
    body = {"name": "A", "organization_id": 1, "value": 1000, "contact_id": 1}
    client.put("/api/deals/1", json={**body, "close_date": "2026-06-01"})
    entries = count(database, stage_change)

    moved = move(client, "A", "Proposal", 0)
    assert (moved["stage"], moved["probability"], moved["late"]) == ("Proposal", 50, True)
    assert get(client, "contacts/1")["status"] == "lead"

    won = move(client, "A", "Won", 0)
    assert (won["probability"], won["close_date"], won["late"]) == (100, today.isoformat(), False)
    assert get(client, "contacts/1")["status"] == "customer"
    assert count(database, stage_change) == entries + 2
    assert get(client, "deals/1/timeline")[0]["from_stage"] == "Proposal"


def test_a_move_that_makes_no_sense_is_refused(client, board):
    assert client.post("/api/deals/99/move", json={"stage": "New", "position": 0}).status_code == 404
    assert client.post("/api/deals/1/move", json={"stage": "Maybe", "position": 0}).status_code == 422
    assert client.post("/api/deals/1/move", json={"stage": "New", "position": -1}).status_code == 422
