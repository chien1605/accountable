"""Request and response shapes, and input checks."""

from datetime import date, datetime
from typing import Annotated, Literal, Self

from pydantic import BaseModel, Field, NaiveDatetime, StringConstraints, model_validator

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Short = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
Long = Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]


class OrganizationIn(BaseModel):
    name: Name
    website: Short = ""
    industry: Short = ""
    notes: Long = ""


class ContactIn(BaseModel):
    name: Name
    status: Status
    email: Short = ""
    phone: Short = ""
    job_title: Short = ""
    organization_id: int | None = None


class DealIn(BaseModel):
    name: Name
    organization_id: int
    contact_id: int | None = None
    stage: Stage = "New"
    value: int = Field(ge=0, le=1_000_000_000_000)
    # Left out, these two get the usual values for the stage.
    probability: int | None = Field(None, ge=0, le=100)
    close_date: date | None = None


class MoveIn(BaseModel):
    stage: Stage
    position: int = Field(ge=0)


class ActivityIn(BaseModel):
    type: ActivityType
    contact_id: int | None = None
    deal_id: int | None = None
    description: Description
    happened_at: NaiveDatetime
    follow_up_date: date | None = None
    done: bool = False

    @model_validator(mode="after")
    def on_a_contact_or_a_deal(self) -> Self:
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("An activity belongs to a contact or a deal, one of the two")
        return self


class Organization(OrganizationIn):
    id: int


class OrganizationRow(Organization):
    contact_count: int
    open_deal_count: int


class Contact(BaseModel):
    id: int
    name: str
    status: Status
    email: str
    phone: str
    job_title: str
    organization_id: int | None
    organization_name: str | None


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int
    organization_name: str
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value: int
    probability: int
    close_date: date
    position: int
    late: bool


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class ContactDetail(Contact):
    deals: list[Deal]


class Activity(BaseModel):
    id: int
    type: ActivityType
    contact_id: int | None
    deal_id: int | None
    description: str
    happened_at: datetime
    follow_up_date: date | None
    done: bool


class Impact(BaseModel):
    """What a delete takes with it, and what stays but loses its link."""

    deleted: dict[str, int]
    kept: dict[str, int]


class ActivityEntry(Activity):
    """An activity in a timeline."""

    kind: Literal["activity"] = "activity"
    deal_name: str | None
    overdue: bool


class StageEntry(BaseModel):
    """A change of stage in a timeline."""

    kind: Literal["stage"] = "stage"
    id: int
    deal_id: int
    deal_name: str
    from_stage: Stage
    to_stage: Stage
    changed_at: datetime


TimelineEntry = Annotated[ActivityEntry | StageEntry, Field(discriminator="kind")]


class MonthWon(BaseModel):
    month: str
    revenue: int
    count: int


class StageFigures(BaseModel):
    stage: Stage
    count: int
    value: int
    expected: float


class FunnelStep(BaseModel):
    stage: Stage
    count: int
    value: int


class FollowUp(ActivityEntry):
    """A follow-up to do, with who it is with and what it is about."""

    who: str
    about: str | None


class RecentActivity(ActivityEntry):
    about: str


class RecentStage(StageEntry):
    about: str


class Dashboard(BaseModel):
    today: date
    open_count: int
    open_value: int
    expected_revenue: float
    won_this_month: int
    won_last_month: int
    monthly: list[MonthWon]
    stages: list[StageFigures]
    funnel: list[FunnelStep]
    follow_ups: list[FollowUp]
    recent: list[Annotated[RecentActivity | RecentStage, Field(discriminator="kind")]]
