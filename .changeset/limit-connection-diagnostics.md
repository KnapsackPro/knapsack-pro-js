---
"@knapsack-pro/core": patch
---

Upon connection failure, limit diagnostics to prevent the risk of a leak in the logs (previously this relied only on CI masking)
