---
'@knapsack-pro/vitest': patch
---

Fail batches when assigned Vitest files do not finish or Vitest reports unhandled errors. Log the affected files and error details, and include the affected paths when retrying failures. Respect Vitest's `dangerouslyIgnoreUnhandledErrors` option.
