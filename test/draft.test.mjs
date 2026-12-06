import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { draft, validate, renderBrief, DraftError } from "../lib/draft.js";

const catalog = JSON.parse(readFileSync(new URL("../templates/catalog.json", import.meta.url), "utf8"));
let pass = 0, fail = 0;
const t = (name, fn) => {
  try { fn(); pass++; console.log(`PASS  ${name}`); }
  catch (e) { fail++; console.log(`FAIL  ${name}\n      ${e.message}`); }
};

const answers = {
  subject: "pricing pages of five analytics tools",
  decide: "choose the tier we buy in January",
  format: "one page, five sections, sources linked",
  source: "a 4,000-row export from our invoicing tool",
  problems: "mixed date formats, duplicate rows, amounts as text",
  target: "one row per invoice, ISO dates, amounts numeric",
  where: "Lisbon, 12-16 March, four nights",
  who: "two adults, one with a bad knee, no more than 90 minutes walking a day",
  must: "the aquarium and the tile museum, under 600 EUR total",
  what: "a 900-line TypeScript file for the checkout API",
  risk: "security and correctness",
  bar: "the repo's lint rules plus the OWASP checklist",
  table: "a 12,000-row product catalogue exported from a spreadsheet",
  trust: "a price comparison page",
  rules: "unique SKUs, prices between 0.01 and 5000, no empty category",
};

t("all five templates draft without an unfilled placeholder", () => {
  for (const tpl of catalog.templates) {
    const r = draft(catalog, tpl.id, answers);
    assert.equal(r.missing.length, 0, `${tpl.id}: ${r.missing.join("; ")}`);
    assert.doesNotMatch(r.description, /\{[a-z]+\}/i);
  }
});

t("every template carries the src-starter tag", () => {
  for (const tpl of catalog.templates) {
    assert.ok(tpl.tags.includes("src-starter"), `${tpl.id} missing src-starter`);
  }
});

t("description ends with the published footer line", () => {
  const r = draft(catalog, "research", answers);
  assert.ok(r.description.trim().endsWith(catalog.footer));
});

t("three questions per template, each with a key and an ask", () => {
  for (const tpl of catalog.templates) {
    assert.equal(tpl.questions.length, 3, `${tpl.id} has ${tpl.questions.length}`);
    for (const q of tpl.questions) assert.ok(q.key && q.ask && q.ask.length > 10, `${tpl.id} bad question`);
  }
});

t("every question key is used in the brief of its own template", () => {
  for (const tpl of catalog.templates) {
    const body = tpl.brief.join("\n");
    for (const q of tpl.questions) assert.ok(body.includes(`{${q.key}}`), `${tpl.id} never uses {${q.key}}`);
  }
});

t("the posted command carries description, reward, duration, mode and tags", () => {
  const r = draft(catalog, "csv", answers, { tags: ["src-starter", "data", "ref:3"] });
  assert.match(r.postCommand, /^taskmarket task create/);
  assert.match(r.postCommand, /--reward 2\b/);
  assert.match(r.postCommand, /--duration 48\b/);
  assert.match(r.postCommand, /--mode bounty\b/);
  assert.match(r.postCommand, /--description /);
  assert.ok(r.tags.includes("ref:3"), "ref tag not appended");
});

t("a missing answer throws instead of printing {placeholder}", () => {
  assert.throws(() => draft(catalog, "research", { subject: "x", decide: "y" }), DraftError);
});

t("an unknown template lists the available ids", () => {
  try { draft(catalog, "nope", answers); assert.fail("should have thrown"); }
  catch (e) { assert.match(e.message, /research/); }
});

t("validate rejects a short description and a leftover placeholder", () => {
  assert.equal(validate("too short").length, 1);
  assert.equal(validate("filler {subject} " .repeat(8)).length, 1);
  assert.equal(validate("x".repeat(200)).length, 0);
});

t("single quotes in an answer survive shell quoting", () => {
  const r = draft(catalog, "research", { ...answers, decide: "the team's own call" });
  assert.match(r.postCommand, /the team/);
});

t("an empty answer array is refused by renderBrief", () => {
  assert.throws(() => renderBrief(catalog.templates[0], {}, ""), DraftError);
});

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
