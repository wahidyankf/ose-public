---
description: How TypeScript webs (@t3-oss/env-nextjs + zod) validate required env vars at startup or build time.
when_to_use: Use when wiring up or debugging typed env-var validation for a Next.js web app.
---

# Startup Validation

## TypeScript webs — `@t3-oss/env-nextjs` + `zod`

```typescript
// apps/<app>/src/env.ts
import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";
export const env = createEnv({
  server: {
    OSE_WEB_CONTENT_DIR: z.string().optional(),
    OSE_WEB_SHOW_DRAFTS: z.string().optional(),
  },
  experimental__runtimeEnv: {},
});
```

```typescript
// apps/<app>/next.config.ts — import triggers build-time validation
import "./src/env";
```

- `t3-env` validates at **build time** — a missing required var fails `nx build`, not at runtime.
- `NEXT_PUBLIC_*` client vars are enforced by t3-env's TypeScript types — a client var without the
  prefix is a compile error.
- Deps: `@t3-oss/env-nextjs` (exact pin, `0.12.0`), `zod` (exact pin, `4.0.5`).
