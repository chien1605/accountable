import { describe, expect, it, vi } from "vitest";
import { api, ApiError } from "./client";

const GENERAL = "That did not work. Check that the app is still running and try again.";

function answer(response: Response) {
  const fetch = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("api", () => {
  it("gets from under /api and returns what came back", async () => {
    const fetch = answer(new Response(JSON.stringify([{ id: 1 }])));

    await expect(api.get("/deals")).resolves.toEqual([{ id: 1 }]);

    expect(fetch).toHaveBeenCalledWith("/api/deals", { method: "GET" });
  });

  it.each([
    ["POST", api.post],
    ["PUT", api.put],
  ])("sends the body of a %s as JSON", async (method, send) => {
    const fetch = answer(new Response("{}"));

    await send("/deals/1", { name: "Pumps" });

    expect(fetch).toHaveBeenCalledWith("/api/deals/1", {
      method,
      headers: { "Content-Type": "application/json" },
      body: '{"name":"Pumps"}',
    });
  });

  it("expects nothing back from a delete", async () => {
    answer(new Response(null, { status: 204 }));

    await expect(api.delete("/deals/1")).resolves.toBeUndefined();
  });

  it.each([
    ["the server's message", JSON.stringify({ detail: "Deal not found" }), 404, "Deal not found"],
    ["a general one for a detail that is not text", JSON.stringify({ detail: [{}] }), 422, GENERAL],
    ["a general one for an answer that is not JSON", "<h1>Bad gateway</h1>", 502, GENERAL],
  ])("fails with %s", async (_, body, status, message) => {
    answer(new Response(body, { status }));

    const failure = await api.get("/deals/9").catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ message, status });
  });

  it("says to check the app is running when nothing answers", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    await expect(api.get("/deals")).rejects.toMatchObject({ message: GENERAL, status: 0 });
  });
});
