// PreToolUse hook of the reviewer subagent: lets through only shell commands that read.
import { readFileSync } from "node:fs";
import process from "node:process";

const COMMANDS = new Set(["cat", "grep", "head", "ls", "tail", "wc"]);
const GIT_SUBCOMMANDS = new Set([
  ...["blame", "diff", "grep", "log", "ls-files"],
  ...["merge-base", "rev-parse", "show", "status"],
]);
// --output writes a file; --ext-diff and --open-files-in-pager run a program. Git also
// takes them shortened, so match the start.
const GIT_UNSAFE_OPTION = /^--(ou|ext|op)/;
// Space, pipe, single quoted, double quoted, escaped character or plain text. Anything
// that would redirect, chain, substitute or expand braces matches none of these.
const PIECE = /([ \t]+)|(\|)|'([^']*)'|"((?:\\.|[^"\\$`])*)"|\\(.)|([^ \t\r\n'"\\|;&<>(){}$`]+)/gy;

// The words of each command in a pipeline, or null if the line does anything else.
function parse(line) {
  const commands = [[]];
  let word;
  let length = 0;
  const endWord = () => {
    if (word !== undefined) commands.at(-1).push(word);
    word = undefined;
  };
  for (const [piece, space, pipe, single, double, escaped, plain] of line.matchAll(PIECE)) {
    length += piece.length;
    if (space) endWord();
    else if (pipe) {
      endWord();
      commands.push([]);
    } else word = (word ?? "") + (single ?? double?.replace(/\\(["\\$`])/g, "$1") ?? escaped ?? plain);
  }
  endWord();
  return length === line.length ? commands : null;
}

function onlyReads([name, ...args]) {
  if (name !== "git") return COMMANDS.has(name);
  const [subcommand, ...options] = args[0] === "--no-pager" ? args.slice(1) : args;
  // In git grep, -O runs a program, and it can be bundled with other letters, as in -nO.
  if (subcommand === "grep" && options.some((option) => /^-[^-]*O/.test(option))) return false;
  return GIT_SUBCOMMANDS.has(subcommand) && !options.some((option) => GIT_UNSAFE_OPTION.test(option));
}

const { tool_input: input } = JSON.parse(readFileSync(0, "utf8"));
// Discarding or merging error output writes no file, so it is left out of the check.
const line = input.command.trim().replace(/ 2>(&1|\/dev\/null)(?= |\||$)/g, "");

if (!parse(line)?.every(onlyReads)) {
  process.stderr.write(
    `Blocked: the reviewer may only read. Use ${[...COMMANDS].join(", ")} or git ` +
      `${[...GIT_SUBCOMMANDS].join(", ")}, joined with | if needed. No cd, ;, && or redirects, ` +
      "and put patterns in single quotes.\n",
  );
  process.exitCode = 2;
}
