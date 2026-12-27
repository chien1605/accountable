"""Adding, reading and editing each kind of record, and what is refused."""

import pytest

from backend.tests.conftest import add, get


def refused(response) -> str:
    assert response.status_code == 422, response.text
    return response.json()["detail"]


def test_add_read_and_edit_an_organization(client):
    added = add(client, "organizations", name="  Acme  ", industry="Retail")
    assert added == {"id": 1, "name": "Acme", "website": "", "industry": "Retail", "notes": ""}

    read = get(client, "organizations/1")
    assert read == {**added, "contacts": [], "deals": []}

    edited = client.put("/api/organizations/1", json={"name": "Acme Ltd", "notes": "Big"}).json()
    assert edited == {"id": 1, "name": "Acme Ltd", "website": "", "industry": "", "notes": "Big"}
    assert get(client, "organizations") == [
        {**edited, "contact_count": 0, "open_deal_count": 0}
    ]


@pytest.mark.parametrize("body", [{}, {"name": ""}, {"name": "   "}, {"name": None}])
def test_an_organization_needs_a_name(client, body):
    assert refused(client.post("/api/organizations", json=body)) == "Name is required"
    assert get(client, "organizations") == []


def organization(client, name="Acme"):
    return add(client, "organizations", name=name)


def person(client, **body):
    return add(client, "contacts", **{"name": "Ada Lovelace", "status": "lead", **body})


def sale(client, **body):
    return add(client, "deals", **{"name": "Big sale", "organization_id": 1, "value": 5000, **body})


def test_add_read_and_edit_a_contact(client):
    organization(client)

    added = person(client, email="ada@acme.example", organization_id=1)
    assert added["organization_name"] == "Acme"
    assert get(client, "contacts") == [added]
    assert get(client, "contacts/1") == {**added, "deals": []}
    assert get(client, "organizations/1")["contacts"] == [added]
    assert get(client, "organizations")[0]["contact_count"] == 1

    body = {"name": "Ada King", "status": "qualified", "organization_id": None}
    edited = client.put("/api/contacts/1", json=body).json()
    assert edited["name"] == "Ada King"
    assert edited["status"] == "qualified"
    assert edited["organization_name"] is None


def test_add_read_and_edit_a_deal(client, today):
    organization(client)
    person(client, organization_id=1)

    added = sale(client, contact_id=1)
    assert added == {
        "id": 1,
        "name": "Big sale",
        "organization_id": 1,
        "organization_name": "Acme",
        "contact_id": 1,
        "contact_name": "Ada Lovelace",
        "stage": "New",
        "value": 5000,
        "probability": 10,
        "close_date": "2026-07-15",
        "position": 0,
        "late": False,
    }
    assert get(client, "deals") == [added]
    assert get(client, "deals/1") == added
    assert get(client, "organizations/1")["deals"] == [added]
    assert get(client, "contacts/1")["deals"] == [added]
    assert get(client, "organizations")[0]["open_deal_count"] == 1

    body = {"name": "Bigger sale", "organization_id": 1, "value": 9000, "close_date": "2026-06-01"}
    edited = client.put("/api/deals/1", json=body).json()
    assert edited["name"] == "Bigger sale"
    assert edited["value"] == 9000
    assert edited["contact_id"] is None
    assert edited["late"] is True


NOTE = {"type": "note", "description": "Met them", "happened_at": "2026-06-10T09:30:00"}


def test_add_and_edit_an_activity(client):
    organization(client)
    person(client, organization_id=1)

    added = add(client, "activities", contact_id=1, **NOTE)
    assert added == {
        "id": 1,
        "contact_id": 1,
        "deal_id": None,
        "follow_up_date": None,
        "done": False,
        **NOTE,
    }

    body = {**added, "type": "call", "follow_up_date": "2026-06-20", "done": True}
    assert client.put("/api/activities/1", json=body).json() == body
    assert client.delete("/api/activities/1").status_code == 204
    assert get(client, "contacts/1/timeline") == []


@pytest.mark.parametrize(
    ("body", "message"),
    [
        ({**NOTE, "contact_id": 1, "deal_id": 1}, "a contact or a deal"),
        ({**NOTE}, "a contact or a deal"),
        ({**NOTE, "contact_id": 9}, "Contact not found"),
        ({**NOTE, "deal_id": 9}, "Deal not found"),
        ({**NOTE, "contact_id": 1, "description": "  "}, "Description is required"),
        ({**NOTE, "contact_id": 1, "type": "meeting"}, "Type"),
        ({"type": "note", "description": "x", "contact_id": 1}, "When is required"),
        ({**NOTE, "contact_id": 1, "happened_at": "2026-06-10T09:30:00Z"}, "When"),
    ],
)
def test_what_is_refused_for_an_activity(client, body, message):
    organization(client)
    person(client, organization_id=1)
    sale(client)

    assert message in refused(client.post("/api/activities", json=body))
    assert get(client, "contacts/1/timeline") == []
    assert get(client, "deals/1/timeline") == []


def test_an_unknown_activity_or_timeline_is_not_found(client):
    assert client.put("/api/activities/9", json={**NOTE, "contact_id": 1}).status_code == 404
    assert client.delete("/api/activities/9").status_code == 404
    assert client.get("/api/contacts/9/timeline").status_code == 404
    assert client.get("/api/deals/9/timeline").status_code == 404


@pytest.mark.parametrize(
    ("resource", "body", "message"),
    [
        ("contacts", {"status": "lead"}, "Name is required"),
        ("contacts", {"name": "A"}, "Status is required"),
        ("contacts", {"name": "A", "status": "lead", "organization_id": 9}, "Organization not found"),
        ("deals", {"organization_id": 1, "value": 1}, "Name is required"),
        ("deals", {"name": "A", "value": 1}, "Organization is required"),
        ("deals", {"name": "A", "organization_id": 1}, "Value is required"),
        ("deals", {"name": "A", "organization_id": 1, "value": None}, "Value is required"),
        ("deals", {"name": "A", "organization_id": 9, "value": 1}, "Organization not found"),
        ("deals", {"name": "A", "organization_id": 1, "value": 1, "contact_id": 9}, "Contact not found"),
        ("deals", {"name": "A", "organization_id": 1, "value": -1}, "Value must be"),
        ("deals", {"name": "A", "organization_id": 1, "value": 2.5}, "Value must be"),
        ("deals", {"name": "A", "organization_id": 1, "value": 1, "probability": 101}, "Probability"),
        ("deals", {"name": "A", "organization_id": 1, "value": 1, "probability": -1}, "Probability"),
    ],
)
def test_what_is_refused(client, resource, body, message):
    organization(client)

    assert message in refused(client.post(f"/api/{resource}", json=body))
    assert get(client, resource) == []


@pytest.mark.parametrize(
    ("resource", "body"),
    [
        ("organizations", {"name": "X"}),
        ("contacts", {"name": "X", "status": "lead"}),
        ("deals", {"name": "X", "organization_id": 1, "value": 1}),
    ],
)
def test_an_unknown_id_is_not_found(client, resource, body):
    assert client.get(f"/api/{resource}/99").status_code == 404
    assert client.get(f"/api/{resource}/99/delete-impact").status_code == 404
    assert client.delete(f"/api/{resource}/99").status_code == 404
    assert client.put(f"/api/{resource}/99", json=body).status_code == 404
