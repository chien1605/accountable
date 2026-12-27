"""What each delete removes and keeps, on the sample data."""

from backend.database import activity, contact, deal, organization, stage_change
from backend.tests.conftest import add, count, get, left_behind, rows

TABLES = (organization, contact, deal, activity, stage_change)


def counts(database) -> dict[str, int]:
    return {table.name: count(database, table) for table in TABLES}


def test_deleting_an_organization(seeded, seeded_client):
    before = counts(seeded)
    deals = rows(seeded, deal, deal.c.organization_id == 1)
    ids = [row["id"] for row in deals]
    activities = rows(seeded, activity, activity.c.deal_id.in_(ids))
    history = rows(seeded, stage_change, stage_change.c.deal_id.in_(ids))
    people = rows(seeded, contact, contact.c.organization_id == 1)
    assert deals and activities and history and people

    impact = get(seeded_client, "organizations/1/delete-impact")
    assert impact == {
        "deleted": {"deals": len(deals), "activities": len(activities)},
        "kept": {"contacts": len(people)},
    }
    assert seeded_client.delete("/api/organizations/1").status_code == 204

    assert counts(seeded) == {
        "organization": before["organization"] - 1,
        "contact": before["contact"],
        "deal": before["deal"] - impact["deleted"]["deals"],
        "activity": before["activity"] - impact["deleted"]["activities"],
        "stage_change": before["stage_change"] - len(history),
    }
    kept = rows(seeded, contact, contact.c.id.in_([row["id"] for row in people]))
    assert [row["organization_id"] for row in kept] == [None] * len(people)
    assert left_behind(seeded) == []


def test_an_id_is_not_used_again(seeded, seeded_client):
    last = max(row["id"] for row in rows(seeded, organization))

    seeded_client.delete(f"/api/organizations/{last}")

    assert add(seeded_client, "organizations", name="New")["id"] == last + 1


def test_deleting_a_contact_keeps_their_deals(seeded, seeded_client):
    before = counts(seeded)
    # A contact with both deals and activities of their own.
    person = next(
        row
        for row in rows(seeded, contact)
        if rows(seeded, deal, deal.c.contact_id == row["id"])
        and rows(seeded, activity, activity.c.contact_id == row["id"])
    )
    deals = rows(seeded, deal, deal.c.contact_id == person["id"])
    own = rows(seeded, activity, activity.c.contact_id == person["id"])
    on_their_deals = rows(seeded, activity, activity.c.deal_id.in_([row["id"] for row in deals]))
    assert on_their_deals

    impact = get(seeded_client, f"contacts/{person['id']}/delete-impact")
    assert impact == {"deleted": {"activities": len(own)}, "kept": {"deals": len(deals)}}
    assert seeded_client.delete(f"/api/contacts/{person['id']}").status_code == 204

    assert counts(seeded) == {
        **before,
        "contact": before["contact"] - 1,
        "activity": before["activity"] - len(own),
    }
    kept = rows(seeded, deal, deal.c.id.in_([row["id"] for row in deals]))
    assert [row["contact_id"] for row in kept] == [None] * len(deals)
    assert rows(seeded, activity, activity.c.id.in_([row["id"] for row in on_their_deals])) == on_their_deals
    assert left_behind(seeded) == []


def test_deleting_a_deal(seeded, seeded_client):
    before = counts(seeded)
    deal_id = rows(seeded, activity, activity.c.deal_id.is_not(None))[0]["deal_id"]
    activities = rows(seeded, activity, activity.c.deal_id == deal_id)
    history = rows(seeded, stage_change, stage_change.c.deal_id == deal_id)

    impact = get(seeded_client, f"deals/{deal_id}/delete-impact")
    assert impact == {"deleted": {"activities": len(activities)}, "kept": {}}
    assert seeded_client.delete(f"/api/deals/{deal_id}").status_code == 204

    assert counts(seeded) == {
        **before,
        "deal": before["deal"] - 1,
        "activity": before["activity"] - len(activities),
        "stage_change": before["stage_change"] - len(history),
    }
    assert left_behind(seeded) == []


def test_deleting_an_activity_removes_only_it(seeded, seeded_client):
    before = counts(seeded)

    assert seeded_client.delete("/api/activities/1").status_code == 204

    assert counts(seeded) == {**before, "activity": before["activity"] - 1}
    assert left_behind(seeded) == []
