// Loading data, and refreshing it after a change. Keys start with [resource, id].
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { flushSync } from "react-dom";
import { moveDeal, type Move } from "../lib/board";
import { today } from "../lib/format";
import { api } from "./client";
import type {
  Activity,
  ActivityInput,
  Contact,
  ContactDetail,
  Dashboard,
  Deal,
  Impact,
  OrganizationDetail,
  OrganizationRow,
  Resource,
  TimelineEntry,
} from "./types";

export function useOrganizations() {
  return useQuery({
    queryKey: ["organizations"],
    queryFn: () => api.get<OrganizationRow[]>("/organizations"),
  });
}

export function useOrganization(id: number) {
  return useQuery({
    queryKey: ["organizations", id],
    queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`),
  });
}

export function useContacts() {
  return useQuery({ queryKey: ["contacts"], queryFn: () => api.get<Contact[]>("/contacts") });
}

export function useContact(id: number) {
  return useQuery({
    queryKey: ["contacts", id],
    queryFn: () => api.get<ContactDetail>(`/contacts/${id}`),
  });
}

export function useDeals() {
  return useQuery({ queryKey: ["deals"], queryFn: () => api.get<Deal[]>("/deals") });
}

export function useDeal(id: number) {
  return useQuery({ queryKey: ["deals", id], queryFn: () => api.get<Deal>(`/deals/${id}`) });
}

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<Dashboard>("/dashboard"),
  });
}

export function useTimeline(resource: "contacts" | "deals", id: number) {
  return useQuery({
    queryKey: [resource, id, "timeline"],
    queryFn: () => api.get<TimelineEntry[]>(`/${resource}/${id}/timeline`),
  });
}

/** The fields of a stored activity that the server takes back. */
export function activityInput(activity: Activity): ActivityInput {
  const { type, contact_id, deal_id, description, happened_at, follow_up_date, done } = activity;
  return { type, contact_id, deal_id, description, happened_at, follow_up_date, done };
}

export function useMarkDone() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (activity: Activity) =>
      api.put(`/activities/${activity.id}`, { ...activityInput(activity), done: true }),
    onSettled: () => client.invalidateQueries(),
  });
}

/**
 * Moves a card: the board changes at once, then the move is saved. A move that fails
 * puts the card back.
 */
export function useMoveDeal() {
  const client = useQueryClient();
  const [error, setError] = useState<Error | null>(null);
  const [, setDrops] = useState(0);
  const save = useMutation({
    mutationKey: ["move"],
    // One at a time, in the order the cards were dropped.
    scope: { id: "move" },
    mutationFn: ({ move }: { move: Move; before: Deal[] }) =>
      api.post(`/deals/${move.id}/move`, { stage: move.stage, position: move.position }),
    onError: (failure, { before }) => {
      client.setQueryData(["deals"], before);
      setError(failure);
    },
    onSettled: () => {
      // Reload once the last of them is saved, not between two.
      if (client.isMutating({ mutationKey: ["move"] }) === 1) return client.invalidateQueries();
    },
  });

  function move(move: Move) {
    const before = client.getQueryData<Deal[]>(["deals"]);
    if (!before) return;
    setError(null);
    // A reload already under way would bring the old places back.
    client.cancelQueries({ queryKey: ["deals"] });
    client.setQueryData(["deals"], moveDeal(before, move, today()));
    // The card must be in its new place before this returns. If the next card is grabbed
    // while this one is still settling, the drag library calls this and measures the board
    // straight afterwards. TanStack Query would only redraw later, so redraw now.
    flushSync(() => setDrops((drops) => drops + 1));
    save.mutate({ move, before });
  }

  return { move, error };
}

export function useImpact(resource: Resource, id: number) {
  return useQuery({
    queryKey: [resource, id, "delete-impact"],
    queryFn: () => api.get<Impact>(`/${resource}/${id}/delete-impact`),
    // Counts must be current each time the question is asked.
    gcTime: 0,
    // Deleting an activity takes nothing else with it, so there is nothing to ask.
    enabled: resource !== "activities",
  });
}

/** Adds a record, or replaces the one with this id, then reloads what is on screen. */
export function useSave<Body>(resource: Resource, id: number | undefined, onSaved: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Body) =>
      id === undefined ? api.post(`/${resource}`, body) : api.put(`/${resource}/${id}`, body),
    onSuccess: onSaved,
    // Also after a failure, so that the screen shows what is stored.
    onSettled: () => client.invalidateQueries(),
  });
}

export function useRemove(resource: Resource, id: number, onRemoved: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete(`/${resource}/${id}`),
    onSuccess: () => {
      onRemoved();
      // The deleted record itself must not be asked for again.
      return client.invalidateQueries({
        predicate: ({ queryKey }) => !(queryKey[0] === resource && queryKey[1] === id),
      });
    },
  });
}
