---
description: Different settings for development vs production, never hardcoded.
when_to_use: Use when a value differs between local development and production and needs to be configured rather than hardcoded.
---

# Practice 8: Use Environment-Specific Configuration

**Principle**: Different settings for development vs production.

**Good Example:**

```bash
# Development
NODE_ENV=development pnpm run dev

# Production
NODE_ENV=production pnpm run build

# .env.example (committed)
DATABASE_URL=
API_KEY=
```

**Bad Example:**

```bash
# Same config everywhere (DO NOT DO THIS)
const DB_URL = "production-db.example.com";  # Hardcoded!
```

**Rationale:**

- Safe local development
- No production credentials in code
- Environment-specific behaviour
- Follows 12-factor app principles
