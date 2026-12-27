"""The sample data, and what `npm run seed` calls.

The data is fixed, and its dates are placed relative to the day it is loaded. Won and
lost deals are placed by month, so the charts are filled on any day of the year.
"""

from calendar import monthrange
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, insert

from backend import rules
from backend.database import Database, activity, contact, deal, organization, stage_change

# name, industry, website, notes
ORGANIZATIONS = [
    ("Harbor Freight Lines", "Logistics", "harborfreightlines", "Runs 120 trucks from two depots."),
    ("Cedar Health Group", "Healthcare", "cedarhealth", "Six clinics. Procurement meets monthly."),
    ("Olive and Oak", "Hospitality", "oliveandoak", "Restaurant group, growing quickly."),
    ("Northfield Builders", "Construction", "northfieldbuilders", "Prefers a call to an email."),
    ("Brightway Trust", "Nonprofit", "brightwaytrust", "Budget is set each April."),
    ("Lumen Learning", "Education", "lumenlearning", "Buys ahead of each school term."),
    ("Sunridge Energy", "Energy", "sunridgeenergy", "Solar installer covering three counties."),
    ("Marlow Retail", "Retail", "marlowretail", "Code freeze from November to January."),
    ("Keystone Insurance", "Insurance", "keystoneinsurance", "Security review needed for new tools."),
    ("Fern Creative", "Design", "ferncreative", "Small studio. Decisions are quick."),
    ("Valley Grain Co-op", "Agriculture", "valleygrain", "Member-owned cooperative."),
    ("Copperline Manufacturing", "Manufacturing", "copperline", "New lead from the spring trade show."),
]

# name, organization, job title, status. Winning a deal has already made some customers.
CONTACTS = [
    ("Priya Nair", "Harbor Freight Lines", "Head of operations", "customer"),
    ("Luis Ortega", "Harbor Freight Lines", "Warehouse manager", "qualified"),
    ("Mei Tanaka", "Harbor Freight Lines", "Finance lead", "customer"),
    ("Amara Okafor", "Cedar Health Group", "Practice director", "customer"),
    ("Daniel Price", "Cedar Health Group", "Clinic manager", "lead"),
    ("Yusuf Demir", "Cedar Health Group", "IT lead", "lead"),
    ("Marco Ruiz", "Olive and Oak", "Owner", "customer"),
    ("Elena Rossi", "Olive and Oak", "General manager", "lead"),
    ("Grace Kim", "Northfield Builders", "Operations director", "customer"),
    ("Owen Walsh", "Northfield Builders", "Safety officer", "qualified"),
    ("Nia Mensah", "Northfield Builders", "Project manager", "qualified"),
    ("Helen Cho", "Brightway Trust", "Chief executive", "customer"),
    ("Samuel Adeyemi", "Brightway Trust", "Fundraising lead", "lead"),
    ("Ben Adler", "Lumen Learning", "Programme director", "customer"),
    ("Clara Novak", "Lumen Learning", "Product owner", "qualified"),
    ("Hugo Martin", "Lumen Learning", "Teacher lead", "lead"),
    ("Ravi Shah", "Sunridge Energy", "Managing director", "customer"),
    ("Ingrid Larsen", "Sunridge Energy", "Field lead", "customer"),
    ("Dana Whitfield", "Marlow Retail", "Retail director", "customer"),
    ("Kofi Boateng", "Marlow Retail", "Store manager", "lead"),
    ("Lucy Grant", "Marlow Retail", "Buyer", "qualified"),
    ("Sofia Lindqvist", "Keystone Insurance", "Claims director", "customer"),
    ("Arjun Mehta", "Keystone Insurance", "Data analyst", "qualified"),
    ("Tom Becker", "Fern Creative", "Studio lead", "customer"),
    ("Zoe Carter", "Fern Creative", "Designer", "lead"),
    ("Joan Petersen", "Valley Grain Co-op", "General manager", "customer"),
    ("Miguel Santos", "Valley Grain Co-op", "Agronomist", "qualified"),
    ("Anna Kowalski", "Copperline Manufacturing", "Plant manager", "lead"),
    ("Peter Hughes", "Copperline Manufacturing", "Purchasing", "lead"),
    ("Rosa Delgado", None, "Consultant", "lead"),
]

# Open deals: name, organization, contact, stage, value, days until close (negative is
# late), days since it reached its stage.
OPEN_DEALS = [
    ("Fleet tracking pilot", "Harbor Freight Lines", "Priya Nair", "New", 8500, 47, 6),
    ("Clinic scheduling", "Cedar Health Group", "Daniel Price", "New", 14000, 61, 9),
    ("Spring menu rollout", "Olive and Oak", "Marco Ruiz", "New", 6200, 68, 13),
    ("Site safety package", "Northfield Builders", "Owen Walsh", "New", 11800, 82, 20),
    ("Donor portal", "Brightway Trust", "Samuel Adeyemi", "New", 9400, 93, 27),
    ("Warehouse sensors", "Harbor Freight Lines", "Luis Ortega", "Qualified", 27500, 34, 16),
    ("Tutor marketplace", "Lumen Learning", "Clara Novak", "Qualified", 16000, 41, 22),
    ("Solar monitoring", "Sunridge Energy", None, "Qualified", 32000, 55, 24),
    ("Point of sale refresh", "Marlow Retail", "Dana Whitfield", "Qualified", 12500, -9, 31),
    ("Patient intake forms", "Cedar Health Group", "Amara Okafor", "Proposal", 22000, 20, 18),
    ("Claims dashboard", "Keystone Insurance", "Sofia Lindqvist", "Proposal", 41000, 27, 8),
    ("Studio booking system", "Fern Creative", "Tom Becker", "Proposal", 7800, -16, 26),
    ("Yield reporting", "Valley Grain Co-op", "Miguel Santos", "Proposal", 18500, 46, 13),
    ("Annual support renewal", "Marlow Retail", "Dana Whitfield", "Negotiation", 36000, 13, 21),
    ("Route planning", "Harbor Freight Lines", "Priya Nair", "Negotiation", 48000, 17, 10),
    ("Curriculum licence", "Lumen Learning", "Ben Adler", "Negotiation", 19500, 4, 3),
]

# Won deals: name, organization, contact, value, months ago, day of that month.
WON_DEALS = [
    ("Onboarding toolkit", "Keystone Insurance", "Sofia Lindqvist", 14500, 11, 16),
    ("Grant tracker", "Brightway Trust", "Helen Cho", 12000, 10, 9),
    ("Crew app", "Northfield Builders", "Grace Kim", 9800, 10, 25),
    ("Loyalty program", "Marlow Retail", "Dana Whitfield", 18200, 9, 11),
    ("Meter import", "Sunridge Energy", "Ravi Shah", 26500, 8, 14),
    ("Brand asset library", "Fern Creative", "Tom Becker", 8200, 8, 28),
    ("Referral tracking", "Cedar Health Group", "Amara Okafor", 17500, 7, 8),
    ("Table booking", "Olive and Oak", "Marco Ruiz", 11600, 7, 27),
    ("Dock scheduling", "Harbor Freight Lines", "Mei Tanaka", 24000, 6, 10),
    ("Enrolment forms", "Lumen Learning", "Ben Adler", 15500, 6, 23),
    ("Silo inventory", "Valley Grain Co-op", "Joan Petersen", 33000, 5, 15),
    ("Policy renewals", "Keystone Insurance", "Sofia Lindqvist", 38000, 4, 6),
    ("Kitchen ordering", "Olive and Oak", "Marco Ruiz", 7600, 4, 27),
    ("Field notes app", "Valley Grain Co-op", "Joan Petersen", 23500, 3, 7),
    ("Stock alerts", "Marlow Retail", "Dana Whitfield", 19000, 3, 24),
    ("Permit manager", "Northfield Builders", "Grace Kim", 29500, 2, 7),
    ("Route optimiser", "Harbor Freight Lines", "Priya Nair", 21000, 2, 19),
    ("Volunteer rota", "Brightway Trust", "Helen Cho", 13800, 2, 29),
    ("Panel maintenance", "Sunridge Energy", "Ingrid Larsen", 42000, 1, 12),
    ("Menu costing", "Olive and Oak", "Marco Ruiz", 11200, 1, 24),
    ("Member billing", "Cedar Health Group", "Amara Okafor", 31000, 0, 4),
    ("Class planner", "Lumen Learning", "Ben Adler", 23500, 0, 9),
    ("Proofing workflow", "Fern Creative", "Tom Becker", 12800, 0, 17),
]

# Lost deals: name, organization, contact, value, months ago, day, furthest stage reached.
LOST_DEALS = [
    ("Cold chain audit", "Olive and Oak", "Elena Rossi", 15000, 7, 6, "Qualified"),
    ("Broker portal", "Keystone Insurance", "Arjun Mehta", 34000, 5, 22, "Proposal"),
    ("Bid management", "Northfield Builders", "Nia Mensah", 21500, 3, 3, "Negotiation"),
    ("Parent messaging", "Lumen Learning", "Hugo Martin", 9000, 2, 15, "New"),
    ("Usage forecasting", "Sunridge Energy", None, 26000, 1, 28, "Proposal"),
]

# Activities: deal or contact name, type, description, days ago, follow-up in days
# (negative is overdue, None is no follow-up), done.
ACTIVITIES = [
    ("Route planning", "email", "Send revised quote", 8, -5, False),
    ("Studio booking system", "call", "Call about sign-off", 6, -3, False),
    ("Annual support renewal", "call", "Confirm renewal terms", 4, 1, False),
    ("Warehouse sensors", "email", "Share sensor spec", 3, 4, False),
    ("Patient intake forms", "note", "Book intake demo", 2, 9, False),
    ("Claims dashboard", "call", "Check budget date", 1, 12, False),
    ("Anna Kowalski", "email", "Send the product overview", 5, 6, False),
    ("Dana Whitfield", "call", "Plan the spring review", 12, 30, False),
    ("Route planning", "call", "Agreed a start date", 4, None, False),
    ("Claims dashboard", "email", "Sent pricing options", 5, None, False),
    ("Warehouse sensors", "note", "Wants a two-site trial first", 11, None, False),
    ("Patient intake forms", "call", "Asked for references", 12, None, False),
    ("Annual support renewal", "email", "Confirmed the decision makers", 17, None, False),
    ("Solar monitoring", "call", "Intro with the operations lead", 19, None, False),
    ("Fleet tracking pilot", "email", "Sent the case study", 2, None, False),
    ("Clinic scheduling", "note", "The demo went well", 7, None, False),
    ("Point of sale refresh", "note", "Waiting for their budget approval", 15, None, False),
    ("Class planner", "call", "Reviewed the first month", 10, None, False),
    ("Proofing workflow", "email", "Send the signed contract", 24, -20, True),
    ("Member billing", "call", "Confirm the go-live date", 35, -30, True),
    ("Priya Nair", "call", "Happy with the rollout so far", 14, None, False),
    ("Yusuf Demir", "email", "Asked about team pricing", 8, None, False),
    ("Rosa Delgado", "note", "Met at the trade show", 25, None, False),
    ("Luis Ortega", "note", "Introduced by Priya", 30, None, False),
    ("Ingrid Larsen", "email", "Asked for a short proposal", 33, None, False),
]

STAGE_GAP = timedelta(days=12)


def day_of_month(today: date, months_ago: int, day: int) -> date:
    """A day in an earlier month, never past the end of that month or later than today."""
    month = today.year * 12 + today.month - 1 - months_ago
    year, month = month // 12, month % 12 + 1
    placed = date(year, month, min(day, monthrange(year, month)[1]))
    return min(placed, today)


def moment(day: date, today: date, order: int) -> datetime:
    """A time on that day. Today's are just after midnight, so they are not in the future."""
    if day >= today:
        return datetime.combine(day, time()) + timedelta(minutes=order)
    return datetime.combine(day, time(9 + order % 8, order % 60))


def _add(conn: Connection, table, **values) -> int:
    return conn.execute(insert(table).values(**values)).inserted_primary_key[0]


def fill(conn: Connection, today: date) -> None:
    """Fills empty tables with the sample data."""
    organizations = {}
    for name, industry, domain, notes in ORGANIZATIONS:
        organizations[name] = _add(
            conn,
            organization,
            name=name,
            industry=industry,
            website=f"https://{domain}.example",
            notes=notes,
        )

    contacts = {}
    domains = {name: domain for name, _, domain, _ in ORGANIZATIONS}
    for i, (name, employer, job_title, status) in enumerate(CONTACTS):
        domain = domains.get(employer, "delgado")
        contacts[name] = _add(
            conn,
            contact,
            name=name,
            organization_id=organizations.get(employer),
            job_title=job_title,
            status=status,
            email=f"{name.lower().replace(' ', '.')}@{domain}.example",
            phone=f"+1 555 {100 + i:04d}",
        )

    deals = {}
    positions = dict.fromkeys(rules.STAGES, 0)

    def add_deal(name, employer, person, stage, value, close_date, path, reached_on):
        deals[name] = _add(
            conn,
            deal,
            name=name,
            organization_id=organizations[employer],
            contact_id=contacts.get(person),
            stage=stage,
            value=value,
            probability=rules.USUAL_PROBABILITY[stage],
            close_date=close_date,
            position=positions[stage],
        )
        positions[stage] += 1
        previous = None
        for step, to_stage in enumerate(path):
            day = reached_on - STAGE_GAP * (len(path) - 1 - step)
            _add(
                conn,
                stage_change,
                deal_id=deals[name],
                from_stage=previous,
                to_stage=to_stage,
                changed_at=moment(day, today, len(deals)),
            )
            previous = to_stage

    def path_to(stage):
        return rules.STAGES[: rules.STAGES.index(stage) + 1]

    for name, employer, person, stage, value, closes_in, moved in OPEN_DEALS:
        close_date = today + timedelta(days=closes_in)
        reached_on = today - timedelta(days=moved)
        add_deal(name, employer, person, stage, value, close_date, path_to(stage), reached_on)

    for name, employer, person, value, months_ago, day in WON_DEALS:
        closed = day_of_month(today, months_ago, day)
        add_deal(name, employer, person, "Won", value, closed, path_to("Won"), closed)

    for name, employer, person, value, months_ago, day, reached in LOST_DEALS:
        closed = day_of_month(today, months_ago, day)
        add_deal(name, employer, person, "Lost", value, closed, (*path_to(reached), "Lost"), closed)

    for i, (about, kind, description, days_ago, follow_up, done) in enumerate(ACTIVITIES):
        _add(
            conn,
            activity,
            type=kind,
            deal_id=deals.get(about),
            contact_id=None if about in deals else contacts[about],
            description=description,
            happened_at=moment(today - timedelta(days=days_ago), today, i),
            follow_up_date=None if follow_up is None else today + timedelta(days=follow_up),
            done=done,
        )


def main() -> None:
    database = Database()
    database.reset(date.today())
    print(f"Reset to the sample data: {database.path}")


if __name__ == "__main__":
    main()
