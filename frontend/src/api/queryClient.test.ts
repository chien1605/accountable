import { MutationObserver, onlineManager } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./client";
import { createQueryClient } from "./queryClient";

afterEach(() => onlineManager.setOnline(true));

function load(queryFn: () => Promise<string>) {
  return createQueryClient().fetchQuery({ queryKey: ["deals"], queryFn, retryDelay: 0 });
}

describe("the query client", () => {
  it.each([
    ["a server error", new ApiError("Broken", 500), 3],
    ["no answer", new ApiError("Gone", 0), 3],
    ["a record that does not exist", new ApiError("Deal not found", 404), 1],
    ["input the server refuses", new ApiError("Too long", 422), 1],
  ])("tries again after %s only if that could help", async (_, error, tries) => {
    const queryFn = vi.fn<() => Promise<string>>().mockRejectedValue(error);

    await expect(load(queryFn)).rejects.toBe(error);

    expect(queryFn).toHaveBeenCalledTimes(tries);
  });

  // The server is on this computer.
  it("loads and saves with no internet", async () => {
    onlineManager.setOnline(false);
    const save = new MutationObserver(createQueryClient(), { mutationFn: async () => "saved" });

    await expect(load(async () => "loaded")).resolves.toBe("loaded");
    await expect(save.mutate()).resolves.toBe("saved");
  });
});
