#!/usr/bin/env node
/**
 * taskmarket-starter <template> [options]
 *
 *   taskmarket-starter list
 *   taskmarket-starter research                       # asks three questions
 *   taskmarket-starter research --answers '{"subject":"…","decide":"…","format":"…"}'
 *   taskmarket-starter csv --ref 2 --answers '{…}' --post
 *
 * Default is a dry run: it prints the brief and the exact `taskmarket task create`
 * command, and posts nothing. --post runs that command, which spends the reward.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import { draft, findTemplate, DraftError } from "../lib/draft.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = join(HERE, "..", "templates", "catalog.json");
const catalog = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));

const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? undefined : argv[i + 1];
};
const has = (name) => argv.includes(`--${name}`);

function usage() {
  console.log(`taskmarket-starter — draft a funded Taskmarket task in three answers

  taskmarket-starter list
  taskmarket-starter <template>                       interactive (three questions)
  taskmarket-starter <template> --answers '<json>'    non-interactive
  taskmarket-starter <template> --answers '<json>' --post   actually create the task

templates: ${catalog.templates.map((t) => t.id).join(", ")}

options:
  --reward <n>       override the suggested reward
  --duration <h>     override the suggested duration in hours
  --mode <mode>      override the mode (default comes from the template)
  --tags <a,b>       override the tags
  --ref <n>          append "ref:<n>" to the tags, to measure which starter was used
  --no-gate          do not require tap:identity:verified workers (default: require them)
  --dry              print only (this is already the default)
  --post             run the printed command (spends the reward)

A posted task carries the tag src-starter and ends with the line:
  ${catalog.footer}`);
}

function list() {
  for (const t of catalog.templates) {
    console.log(`${t.id.padEnd(12)} ${t.label}`);
    console.log(`${"".padEnd(12)} ${t.mode} · reward ${t.reward} · ${t.duration}h · tags ${t.tags.join(",")}`);
  }
}

async function ask(template) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answers = {};
    for (const q of template.questions) {
      const a = (await rl.question(`? ${q.ask}\n  > `)).trim();
      if (!a) throw new DraftError(`No answer for "${q.key}" — nothing drafted.`);
      answers[q.key] = a;
    }
    return answers;
  } finally {
    rl.close();
  }
}

async function main() {
  const cmd = argv[0];
  if (!cmd || cmd === "help" || has("help")) return usage();
  if (cmd === "list") return list();

  const template = findTemplate(catalog, cmd); // throws DraftError with the id list
  const raw = flag("answers");
  const answers = raw ? JSON.parse(raw) : await ask(template);

  const tags = flag("tags") ? flag("tags").split(",") : [...template.tags];
  const ref = flag("ref");
  if (ref && !tags.includes(`ref:${ref}`)) tags.push(`ref:${ref}`);

  const result = draft(catalog, template.id, answers, {
    reward: flag("reward") ? Number(flag("reward")) : undefined,
    duration: flag("duration") ? Number(flag("duration")) : undefined,
    mode: flag("mode"),
    tags,
    extraFlags: has("no-gate") ? [] : ["--require-verified tap:identity:verified"],
  });

  if (result.missing.length) {
    console.error("Draft is not postable:\n - " + result.missing.join("\n - "));
    process.exitCode = 1;
    return;
  }

  console.log("\n--- brief ---\n");
  console.log(result.description);
  console.log("\n--- command (dry run, nothing posted) ---\n");
  console.log(result.postCommand);
  console.log(`\nreward ${result.reward} · duration ${result.duration}h · mode ${result.mode} · tags ${result.tags}`);

  if (has("post")) {
    console.log("\n--post given: creating the task, which spends the reward.");
    const [bin, ...args] = result.postCommand.replace(/\\\n\s*/g, " ").split(/\s+/);
    const r = spawnSync(bin, args, { stdio: "inherit" });
    if (r.status !== 0) {
      console.error(`\nThe Taskmarket CLI exited ${r.status}. Nothing was posted.`);
      process.exitCode = r.status ?? 1;
    }
  } else {
    console.log("\nNothing was posted. Add --post to create it, or copy the command above.");
  }
}

main().catch((err) => {
  if (err instanceof DraftError) {
    console.error(err.message);
    process.exitCode = 2;
  } else {
    console.error(err?.message || err);
    process.exitCode = 1;
  }
});
