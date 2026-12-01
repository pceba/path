---
slug: <kebab-case>
model: <deepseek-v4-pro | deepseek-flash | agy>
reviewer: <agy | reviewer subagent>
needs-decisions: [] # e.g. [D1, D13]
deps-approved: false
port: <59x0>
owned:
  - <glob>
read-only:
  - <glob>
---

# <Title>

## Why

<Two or three sentences: the user or business problem, with a pointer to the strategy doc.>

## Do

1. <Step, concrete, one change each.>
2. <Point to an existing file to copy the pattern from.>
3. <Exact UI copy in Spanish if any; the worker must not invent copy.>

## Do not

- <Things that look tempting but are out of scope.>

## Done when

- <Observable result 1.>
- <Observable result 2.>

## Checks

```powershell
npm run typecheck; npm run lint; npx prettier --check .; npm test
node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/<file>.md
# plus the specs for this brief, desktop and mobile-375, against BASE_URL
```

## Stop and ask if

- <Condition that needs Pablo.>
