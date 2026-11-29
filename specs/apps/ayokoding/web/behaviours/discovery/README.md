# Discovery Document Behaviours

> **Audience**: Engineers, Technical Product/Project Managers
>
> **Plain-language summary**: Readers and crawlers can identify and discover the same published
> content through page metadata, the sitemap, the feed, and robots instructions.

## Contents

- [Discovery documents](./discovery-documents.feature) — canonical metadata, locale links,
  sitemap visibility and size limit, RSS entries and publication dates, the configured site origin, and robots
  responses. Bindings are implemented.
- [Production caching](./http-caching.feature) — revalidation with a strong validator and 304, the no-store
  responses, the catalog-failure response, distinct validators, fingerprinted assets, and the brief cache of a
  permanent redirect. Bindings are implemented.
