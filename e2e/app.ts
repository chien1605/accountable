// Starts, stops and resets the app for the tests, on its own ports and database.
import { test as base, expect } from "@playwright/test";
import { execFileSync, execSync, spawn, type ChildProcess } from "node:child_process";
import { rmSync } from "node:fs";
import { connect } from "node:net";
import { fileURLToPath } from "node:url";

export const API_PORT = 8100;
export const WEB_PORT = 5180;

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DATABASE = fileURLToPath(new URL("../data/e2e.db", import.meta.url));
const env = {
  ...process.env,
  ACCOUNTABLE_DB: DATABASE,
  UVICORN_PORT: String(API_PORT),
  ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
};

let server: ChildProcess | undefined;
let output = "";

function listening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function until(check: () => Promise<boolean>, message: () => string) {
  const deadline = Date.now() + 60_000;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(message());
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

/** Runs `npm run dev`, the same command a person uses. */
export async function startApp() {
  for (const port of [API_PORT, WEB_PORT]) {
    if (await listening(port)) throw new Error(`Port ${port} is already in use`);
  }
  output = "";
  server = spawn("npm run dev", {
    cwd: ROOT,
    env,
    shell: true,
    // A process group of its own, so that stopping it takes its children too.
    detached: process.platform !== "win32",
  });
  server.stdout?.on("data", (chunk) => (output += chunk));
  server.stderr?.on("data", (chunk) => (output += chunk));
  await until(
    async () => {
      try {
        return (await fetch(`http://127.0.0.1:${WEB_PORT}/api/health`)).ok;
      } catch {
        return false;
      }
    },
    () => `The app did not start.\n${output}`,
  );
}

export async function stopApp() {
  if (!server?.pid) return;
  if (process.platform === "win32") {
    execFileSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  } else {
    process.kill(-server.pid, "SIGTERM");
  }
  server = undefined;
  for (const port of [API_PORT, WEB_PORT]) {
    await until(
      async () => !(await listening(port)),
      () => `Port ${port} is still in use after stopping the app`,
    );
  }
}

/** Runs `npm run seed` against the test database, with the app running or not. */
export function resetData() {
  execSync("npm run seed", { cwd: ROOT, env, stdio: "pipe" });
}

type Fixtures = {
  /** Every test starts from the sample data. */
  sample: void;
  /** Console errors and warnings, page errors and requests that leave the computer. */
  problems: string[];
};

export const test = base.extend<Fixtures, { app: void }>({
  app: [
    async ({}, use) => {
      rmSync(DATABASE, { force: true });
      await startApp();
      await use();
      await stopApp();
    },
    { scope: "worker", auto: true, timeout: 90_000 },
  ],
  sample: [
    async ({}, use) => {
      resetData();
      await use();
    },
    { auto: true },
  ],
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") {
          problems.push(`console ${message.type()}: ${message.text()}`);
        }
      });
      page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
      page.on("request", (request) => {
        const url = new URL(request.url());
        if (url.protocol !== "data:" && url.hostname !== "127.0.0.1") {
          problems.push(`request left the computer: ${request.url()}`);
        }
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
