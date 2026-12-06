/**
 * Pure drafting logic for taskmarket-starter. No I/O here so it can be tested.
 *
 * draft(catalog, templateId, answers) -> { description, reward, duration, mode, tags, postCommand, missing }
 */
export class DraftError extends Error {
  constructor(message) { super(message); this.name = "DraftError"; }
}

export function findTemplate(catalog, id) {
  const t = (catalog.templates || []).find((x) => x.id === id);
  if (!t) {
    const ids = (catalog.templates || []).map((x) => x.id).join(", ");
    throw new DraftError(`Unknown template "${id}". Available: ${ids}`);
  }
  return t;
}

/** Render a brief, refusing to emit an unfilled placeholder. */
export function renderBrief(template, answers, footer) {
  const filled = (template.brief || []).map((line) =>
    line.replace(/\{(\w+)\}/g, (_, key) => {
      const value = (answers[key] ?? "").toString().trim();
      if (!value) throw new DraftError(`Missing answer for "${key}" (template ${template.id})`);
      return value;
    })
  );
  const block = filled.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return footer ? `${block}\n\n---\n${footer}` : block;
}

/** Length check against the acceptance bar we advertise in the brief. */
export function validate(description, { minLength = 80 } = {}) {
  const problems = [];
  const text = description.trim();
  if (text.length < minLength) problems.push(`description is ${text.length} chars, needs at least ${minLength}`);
  if (/\{[a-z]+\}/i.test(text)) problems.push("description still contains an unfilled {placeholder}");
  return problems;
}

/**
 * Quote a value for a shell command. Plain words stay unquoted so the printed
 * command is readable; anything with shell metacharacters gets single quotes.
 */
function sh(value) {
  const s = String(value);
  if (/^[A-Za-z0-9 ._\-/:,]+$/.test(s) && !s.includes("'")) return `"${s}"`;
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

export function draft(catalog, templateId, answers, options = {}) {
  const template = findTemplate(catalog, templateId);
  const footer = options.footer ?? catalog.footer ?? "";
  const description = renderBrief(template, answers, footer);
  const reward = options.reward ?? template.reward;
  const duration = options.duration ?? template.duration;
  const mode = options.mode ?? template.mode;
  const tags = (options.tags ?? template.tags ?? []).join(",");
  const missing = validate(description, options);

  const postCommand = [
    "taskmarket task create",
    `--description ${sh(description)}`,
    `--reward ${reward}`,
    `--duration ${duration}`,
    `--mode ${mode}`,
    `--tags ${sh(tags)}`,
    ...(options.extraFlags || []),
  ].join(" \\\n  ");

  return { template, description, reward, duration, mode, tags, postCommand, missing };
}
