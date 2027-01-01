import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeServer } from "../test/render";
import {
  useContact,
  useContacts,
  useDashboard,
  useDeal,
  useDeals,
  useImpact,
  useMoveDeal,
  useOrganization,
  useOrganizations,
  useRemove,
  useSave,
  useTimeline,
} from "./queries";
import { createQueryClient } from "./queryClient";
import type { Deal } from "./types";

const DEAL: Deal = {
  id: 3,
  name: "Pumps",
  organization_id: 1,
  organization_name: "Acme",
  contact_id: null,
  contact_name: null,
  stage: "New",
  value: 1000,
  probability: 10,
  close_date: "2030-01-01",
  position: 0,
  late: false,
};

let client: QueryClient;
beforeEach(() => {
  client = createQueryClient();
});

function run<T>(hook: () => T) {
  return renderHook(hook, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

const requests = (sent: ReturnType<typeof fakeServer>) => sent.map(({ method, path }) => `${method} ${path}`);

const LOADERS: [string, () => { data: unknown }, string][] = [
  ["the organizations", useOrganizations, "/organizations"],
  ["one organization", () => useOrganization(4), "/organizations/4"],
  ["the contacts", useContacts, "/contacts"],
  ["one contact", () => useContact(4), "/contacts/4"],
  ["the deals", useDeals, "/deals"],
  ["one deal", () => useDeal(4), "/deals/4"],
  ["the dashboard", useDashboard, "/dashboard"],
  ["a contact's timeline", () => useTimeline("contacts", 4), "/contacts/4/timeline"],
  ["a deal's timeline", () => useTimeline("deals", 4), "/deals/4/timeline"],
  ["what a delete would take", () => useImpact("deals", 4), "/deals/4/delete-impact"],
];

describe("loading", () => {
  it.each(LOADERS)("gets %s", async (_, useData, path) => {
    const sent = fakeServer({ [`GET ${path}`]: { found: path } });

    const { result } = run(useData);

    await waitFor(() => expect(result.current.data).toEqual({ found: path }));
    expect(requests(sent)).toEqual([`GET ${path}`]);
  });

  it("asks nothing about deleting an activity", () => {
    const sent = fakeServer();

    run(() => useImpact("activities", 4));

    expect(sent).toEqual([]);
  });

  it("counts again each time the delete question is asked", async () => {
    const sent = fakeServer({ "GET /deals/4/delete-impact": { deleted: {}, kept: {} } });
    const first = run(() => useImpact("deals", 4));
    await waitFor(() => expect(first.result.current.data).toBeDefined());
    first.unmount();
    await waitFor(() => expect(client.getQueryCache().getAll()).toEqual([]));

    const again = run(() => useImpact("deals", 4));

    // The old counts are not shown while the new ones are fetched.
    expect(again.result.current.data).toBeUndefined();
    await waitFor(() => expect(again.result.current.data).toBeDefined());
    expect(sent).toHaveLength(2);
  });
});

describe("saving a record", () => {
  function save(id: number | undefined, answers: Record<string, unknown> = {}) {
    const sent = fakeServer(answers);
    const onSaved = vi.fn();
    const { result } = run(() => ({
      list: useContacts(),
      save: useSave<{ name: string }>("contacts", id, onSaved),
    }));
    return { sent, onSaved, result };
  }

  it.each([
    ["adds a new one", undefined, "POST /contacts"],
    ["replaces the one with that id", 4, "PUT /contacts/4"],
  ])("%s, then reloads the screen", async (_, id, request) => {
    const { sent, onSaved, result } = save(id);
    await waitFor(() => expect(result.current.list.data).toBeDefined());

    act(() => result.current.save.mutate({ name: "Ada" }));

    await waitFor(() => expect(requests(sent)).toEqual(["GET /contacts", request, "GET /contacts"]));
    expect(sent[1].body).toEqual({ name: "Ada" });
    expect(onSaved).toHaveBeenCalled();
  });

  it("that fails says why, and still shows what is stored", async () => {
    const { sent, onSaved, result } = save(4, {
      "PUT /contacts/4": new Response(JSON.stringify({ detail: "Name is too long" }), { status: 422 }),
    });
    await waitFor(() => expect(result.current.list.data).toBeDefined());

    act(() => result.current.save.mutate({ name: "Ada" }));

    await waitFor(() => expect(result.current.save.error?.message).toBe("Name is too long"));
    await waitFor(() =>
      expect(requests(sent)).toEqual(["GET /contacts", "PUT /contacts/4", "GET /contacts"]),
    );
    expect(onSaved).not.toHaveBeenCalled();
  });
});

describe("removing a record", () => {
  it("reloads the screen without asking for the deleted record again", async () => {
    const sent = fakeServer({ "DELETE /deals/3": new Response(null, { status: 204 }) });
    const onRemoved = vi.fn();
    const { result } = run(() => ({
      list: useDeals(),
      one: useDeal(3),
      remove: useRemove("deals", 3, onRemoved),
    }));
    await waitFor(() => expect(result.current.one.data && result.current.list.data).toBeDefined());

    act(() => result.current.remove.mutate());

    await waitFor(() => expect(result.current.remove.isSuccess).toBe(true));
    expect(onRemoved).toHaveBeenCalled();
    expect(requests(sent).slice(2)).toEqual(["DELETE /deals/3", "GET /deals"]);
  });
});

describe("moving a deal", () => {
  it("does nothing before the board has loaded", () => {
    const sent = fakeServer();
    const { result } = run(useMoveDeal);

    act(() => result.current.move({ id: 3, stage: "Won", position: 0 }));

    expect(sent).toEqual([]);
    expect(client.getQueryData(["deals"])).toBeUndefined();
  });

  it("is not undone by a reload that was already under way", async () => {
    fakeServer({ "GET /deals": [DEAL] });
    const { result } = run(() => ({ deals: useDeals(), ...useMoveDeal() }));
    await waitFor(() => expect(result.current.deals.data).toEqual([DEAL]));

    // From here the reload hangs until released, and the save never answers.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    vi.stubGlobal("fetch", async (_: string, init?: RequestInit) => {
      if (init?.method === "POST") return new Promise<Response>(() => {});
      await held;
      return new Response(JSON.stringify([DEAL]));
    });
    act(() => void client.invalidateQueries({ queryKey: ["deals"] }));
    act(() => result.current.move({ id: 3, stage: "Proposal", position: 0 }));
    await act(async () => release());

    expect(result.current.deals.data?.[0].stage).toBe("Proposal");
  });
});
