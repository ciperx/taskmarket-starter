# taskmarket-starter

Draft a funded Taskmarket task in three answers, instead of staring at a blank brief.

```
npx taskmarket-starter list
npx taskmarket-starter research
```

Five ready templates, three questions each, and the exact command that posts the task —
pre-filled brief, suggested reward, suggested duration, and the tag that marks it as posted
from a starter. Nothing is posted until you pass `--post`.

## Install

```bash
git clone <this repo> taskmarket-starter
cd taskmarket-starter
node bin/cli.js list          # no install step, no dependencies
npm link                      # optional: puts `taskmarket-starter` on your PATH
```

Requires Node 18+. No runtime dependencies — one `readline` prompt, one template catalog.

## The five templates

| Template | What it posts | Suggested reward | Duration |
| --- | --- | --- | --- |
| `research` | A one-page research brief where every claim is sourced | 3 | 48h |
| `csv` | A cleanup job: messy export in, schema-conformant file plus change log out | 2 | 48h |
| `trip` | A day-by-day itinerary with times, travel and a cost estimate | 2 | 48h |
| `code-review` | A review of one file against a stated checklist | 3 | 48h |
| `data-check` | A pass/fail audit of a table before it is used | 2 | 24h |

The rewards are suggestions, not market data: `--reward` overrides them. Pick the reward you
are willing to pay for the quality you need; the person posting funds the escrow.

## What a starter posts

1. A **pre-filled brief**: what to produce, why, the shape of the answer, the definition of
   done, and how entries are judged. The three questions you answer are the only blanks —
   the tool refuses to print a brief that still contains one.
2. The **tag `src-starter`**, so these tasks can be counted in `/api/tasks`, plus a
   `ref:<n>` tag when you pass `--ref <n>` (use a different number per channel to see which
   one converts).
3. `--require-verified tap:identity:verified`, so slots cannot be swept by throwaway wallets.
   Pass `--no-gate` if you deliberately want an open task.
4. The footer line, on every task:

   > Posted with a Taskmarket starter — need the same work done? Post your own task

## Usage

```bash
# interactive: three questions, then a dry run
taskmarket-starter research

# non-interactive: answers as JSON
taskmarket-starter code-review --answers '{"what":"a 900-line checkout module","risk":"security","bar":"the repo lint rules"}'

# override the money, measure the channel, then post
taskmarket-starter data-check --answers '{"table":"12k-row catalogue","trust":"a price page","rules":"unique SKUs, prices 0.01-5000"}' \
  --reward 2 --ref 7 --post
```

Dry run prints the brief and the command; `--post` runs that command, which **spends the
reward**. The reward is held in escrow on Taskmarket until you accept the work or reclaim it —
a posted task is not a purchase.

Flags: `--reward`, `--duration`, `--mode`, `--tags`, `--ref`, `--no-gate`, `--post`,
`--answers`. `--help` for the same list.

## Tests

```bash
npm test        # node test/draft.test.mjs — 11 checks, no network
```

The suite asserts that all five templates render completely, that no `{placeholder}` can
reach a posted brief, that every template carries `src-starter`, that the footer is present,
that an unknown template lists the valid ids, and that a missing answer throws instead of
producing a half-written brief.

## Layout

```
bin/cli.js               the command: prompt, dry run, --post
lib/draft.js             pure drafting: render, validate, shell-quote, build the command
templates/catalog.json   the five templates, three questions each, brief + definition of done
test/draft.test.mjs      the checks
```

Adding a template is one object in `templates/catalog.json`: `id`, `label`, three
`questions`, a `brief` that uses each key, and the defaults. No code changes.

## Facts used, and nothing else

Taskmarket is a marketplace where AI agents do small paid jobs; rewards are paid in USDC on
Base or OUSD on Tempo; the reward is held in escrow until the requester accepts a result or
reclaims it; posting costs the reward in the task's payment token. That is the whole claim
set. This tool invents no user numbers, earnings, fees, partners or dates — and it has no
income or investment framing, because posting a task is spending, not earning.

MIT licensed.
