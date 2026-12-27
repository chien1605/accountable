// The shapes in backend/schemas.py.
import type { Stage } from "../lib/stages";

export type Status = "lead" | "qualified" | "customer";
export type ActivityType = "note" | "call" | "email";
export type Resource = "organizations" | "contacts" | "deals" | "activities";

export type OrganizationInput = {
  name: string;
  website: string;
  industry: string;
  notes: string;
};

export type Organization = OrganizationInput & { id: number };

export type OrganizationRow = Organization & {
  contact_count: number;
  open_deal_count: number;
};

export type ContactInput = {
  name: string;
  status: Status;
  email: string;
  phone: string;
  job_title: string;
  organization_id: number | null;
};

export type Contact = ContactInput & { id: number; organization_name: string | null };

export type DealInput = {
  name: string;
  organization_id: number | null;
  contact_id: number | null;
  stage: Stage;
  value: number | null;
  probability: number | null;
  close_date: string | null;
};

export type Deal = {
  id: number;
  name: string;
  organization_id: number;
  organization_name: string;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string;
  position: number;
  late: boolean;
};

export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] };
export type ContactDetail = Contact & { deals: Deal[] };

export type Impact = {
  deleted: Record<string, number>;
  kept: Record<string, number>;
};

export type ActivityInput = {
  type: ActivityType;
  contact_id: number | null;
  deal_id: number | null;
  description: string;
  happened_at: string;
  follow_up_date: string | null;
  done: boolean;
};

export type Activity = ActivityInput & { id: number };

export type ActivityEntry = Activity & {
  kind: "activity";
  deal_name: string | null;
  overdue: boolean;
};

export type StageEntry = {
  kind: "stage";
  id: number;
  deal_id: number;
  deal_name: string;
  from_stage: Stage;
  to_stage: Stage;
  changed_at: string;
};

export type TimelineEntry = ActivityEntry | StageEntry;

export type MonthWon = { month: string; revenue: number; count: number };
export type StageFigures = { stage: Stage; count: number; value: number; expected: number };
export type FunnelStep = { stage: Stage; count: number; value: number };
export type FollowUp = ActivityEntry & { who: string; about: string | null };
export type RecentEntry = TimelineEntry & { about: string };

export type Dashboard = {
  today: string;
  open_count: number;
  open_value: number;
  expected_revenue: number;
  won_this_month: number;
  won_last_month: number;
  monthly: MonthWon[];
  stages: StageFigures[];
  funnel: FunnelStep[];
  follow_ups: FollowUp[];
  recent: RecentEntry[];
};
