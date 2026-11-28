# P4-Redirects: www redirect modules and rule counts

Counted with the documented Node export, which imports each module under `apps/ayokoding-www/src/redirects/` and reads
its named array. The export written to the scratchpad matches the committed `testdata/www-redirects.json` byte for byte.

| Module                  | Export name                 | Rules  | Temporary (`permanent: false`) |
| ----------------------- | --------------------------- | ------ | ------------------------------ |
| `locale-entry.ts`       | `localeEntryRedirects`      | 13     | 0                              |
| `content-namespace.ts`  | `contentNamespaceRedirects` | 5      | 0                              |
| `learn-reorg.ts`        | `learnReorgRedirects`       | 16     | 3 (the by-example parents)     |
| `course-rehome.ts`      | `courseRehomeRedirects`     | 40     | 0                              |
| `learn-home.ts`         | `learnHomeRedirects`        | 1      | 0                              |
| `learn-three-bucket.ts` | `learnThreeBucketRedirects` | 12     | 0                              |
| **Total**               |                             | **87** | **3**                          |

The total equals the export's 87 rules. `course-rehome.ts` holds 37 rehomed slugs and 3 browse roots that the old site redirects to the course library, which is 40.
