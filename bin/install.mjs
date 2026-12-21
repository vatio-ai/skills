#!/usr/bin/env node
// npx @vatio-ai/skills -- copies the Vatio skill into the project the command
// runs in, for every coding agent at once:
//   .agents/skills/   Codex, Cursor, Gemini CLI, GitHub Copilot, OpenCode, Cline, Amp
//   .claude/skills/   Claude Code, which does not read .agents/
// and connects the Vatio MCP the skills build and test the agent with:
//   .mcp.json         Claude Code, which asks before using a project's server
//   .cursor/mcp.json  Cursor, when the project has a .cursor/
// Running it again overwrites the copies with this version's; an MCP entry
// already there is left as it is.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const usage = `usage: npx @vatio-ai/skills [--dir PATH] [--no-mcp]

Copies the Vatio skill (vatio) into PATH/.agents/skills and
PATH/.claude/skills,
and adds the Vatio MCP (https://vatio.ai/mcp) to PATH/.mcp.json and,
when there is a PATH/.cursor, PATH/.cursor/mcp.json. --no-mcp leaves
those alone. PATH defaults to the current directory.`;

const args = process.argv.slice(2);
let root = process.cwd();
let mcp = true;
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "-h" || arg === "--help") {
    console.log(usage);
    process.exit(0);
  } else if (arg === "--no-mcp") {
    mcp = false;
  } else if (arg === "--dir" && args[i + 1]) {
    root = args[++i];
  } else {
    console.error(`Unknown argument: ${arg}\n\n${usage}`);
    process.exit(1);
  }
}

if (!existsSync(root)) {
  console.error(`No such directory: ${root}`);
  process.exit(1);
}

const source = join(dirname(fileURLToPath(import.meta.url)), "..", "skills");
// Left next to each copy, so a project's copy can be told from the published one.
const VERSION_FILE = ".vatio-skills-version";
const { version } = JSON.parse(readFileSync(join(source, "..", "package.json"), "utf8"));
// Skills this package used to ship, and what replaced them (null: nothing).
// Left in place, an old copy would keep answering requests.
const RETIRED = {
  "vatio-new": "vatio",
  "vatio-add-to-app": "vatio",
  "vatio-init": "vatio",
  "vatio-improve": "vatio",
  "vatio-analyze": "vatio",
  "vatio-share-session": null,
};
const skills = readdirSync(source, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

for (const target of [".agents/skills", ".claude/skills"]) {
  for (const skill of skills) {
    const dest = join(root, target, skill);
    cpSync(join(source, skill), dest, { recursive: true, force: true });
    writeFileSync(join(dest, VERSION_FILE), `${version}\n`);
    console.log(`  ${relative(process.cwd(), join(dest, "SKILL.md")) || dest}`);
  }
  for (const [old, current] of Object.entries(RETIRED)) {
    const dest = join(root, target, old);
    if (!installedByUs(dest, old)) continue;
    rmSync(dest, { recursive: true, force: true });
    console.log(`  removed ${relative(process.cwd(), dest) || dest}${current ? ` (now ${current})` : ""}`);
  }
}

function installedByUs(dir, name) {
  try {
    return readFileSync(join(dir, "SKILL.md"), "utf8").includes(`\nname: ${name}\n`);
  } catch {
    return false;
  }
}

const base = String(process.env.VATIO_BASE_URL ?? "").trim().replace(/\/+$/, "") || "https://vatio.ai";
const mcpUrl = `${base}/mcp`;
if (mcp) {
  addServer(join(root, ".mcp.json"), { type: "http", url: mcpUrl });
  if (existsSync(join(root, ".cursor"))) addServer(join(root, ".cursor", "mcp.json"), { url: mcpUrl });
}

// Adds `vatio` to an MCP config's servers, keeping everything else in it. A
// file that is not JSON is the developer's to fix, not ours to replace.
function addServer(file, server) {
  const shown = relative(process.cwd(), file) || file;
  let config = {};
  if (existsSync(file)) {
    try {
      config = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      console.log(`  ${shown} is not valid JSON: left alone. Add the Vatio MCP (${mcpUrl}) to it yourself.`);
      return;
    }
  }
  config.mcpServers ??= {};
  if (config.mcpServers.vatio) {
    console.log(`  ${shown} already has the Vatio MCP`);
    return;
  }
  config.mcpServers.vatio = server;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
  console.log(`  ${shown}: the Vatio MCP (${mcpUrl})`);
}

console.log(`
Then, in Claude Code, approve the vatio server it asks about (or run /mcp) and
sign in to Vatio; in another coding agent, connect ${mcpUrl}. Ask it to build,
change or improve a Vatio agent, or run /vatio, and it will use the skill.
Docs: https://vatio.ai/docs/mcp`);

