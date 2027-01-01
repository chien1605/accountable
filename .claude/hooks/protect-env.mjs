// PreToolUse hook: stops the agent from editing .env, with a file tool or through a shell.
import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

// ".env" as a whole file name: not ".env.example", ".envrc" or "process.env".
const NAMES_ENV_FILE = /(?<![\w.-])\.env(?![\w.-])/i;

const { tool_input: input } = JSON.parse(readFileSync(0, "utf8"));
// A shell command is refused for any mention of the file, even one that only reads it:
// there are too many ways to write a file to pick out the harmless commands.
const touchesEnvFile = input.command
  ? NAMES_ENV_FILE.test(input.command)
  : path.basename(input.file_path ?? input.notebook_path ?? "").toLowerCase() === ".env";

if (touchesEnvFile) {
  process.stderr.write("Blocked: the agent may not edit .env. Ask the user to make the change.\n");
  process.exitCode = 2;
}
