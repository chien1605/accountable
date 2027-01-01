// Stop hook: runs the quick check when the agent finishes a turn, and hands a failure back to it.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import process from "node:process";
import { stripVTControlCharacters } from "node:util";

const { stop_hook_active: alreadyBlocked } = JSON.parse(readFileSync(0, "utf8"));

// Block only once, so that a failure the agent cannot fix does not loop.
if (!alreadyBlocked) {
  const check = spawnSync("npm run check:quick 2>&1", {
    cwd: process.env.CLAUDE_PROJECT_DIR,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    shell: true,
  });
  if (check.status !== 0) {
    const output = stripVTControlCharacters(check.stdout || String(check.error));
    process.stderr.write(`npm run check:quick failed. Fix what it found.\n\n${shorten(output)}`);
    process.exitCode = 2;
  }
}

// Claude Code cuts off hook output after 10,000 characters. The quick checks report at the
// start, and the web tests and the table of what failed come at the end, so keep both ends.
function shorten(text) {
  if (text.length <= 9000) return text;
  const note = "[... cut: run npm run check:quick to see it all ...]";
  return `${text.slice(0, 3000)}\n${note}\n${text.slice(-6000)}`;
}
