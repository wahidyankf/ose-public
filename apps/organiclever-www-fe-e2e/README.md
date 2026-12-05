# organiclever-www-fe-e2e

This project checks OrganicLever's coming-soon placeholder in a real browser. It runs a
minimal smoke test: the headline and the paused-product note are visible, the page has no
forms, and the static page meets its WCAG-focused checks from a visitor's point of view. 🌱

## Run the suite

```bash
# Install Chromium once on this machine
./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec nx -- run organiclever-www-fe-e2e:install

# Run all browser scenarios; the test target starts the site it needs
./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run organiclever-www-fe-e2e:test:e2e
```

For an interactive investigation, use
`./hippo run --class service --resource-tier standard --disk-path . -- npm exec nx -- run organiclever-www-fe-e2e:test:e2e:ui`.
To open the last report, use
`./hippo run --class service --resource-tier standard --disk-path . -- npm exec nx -- run organiclever-www-fe-e2e:test:e2e:report`.

## Checks and specs

```bash
npm exec nx -- run organiclever-www-fe-e2e:test:quick
npm exec nx -- run organiclever-www-fe-e2e:test:behaviour:coverage
npm exec nx -- run organiclever-www-fe-e2e:test:e2e
```

The default target is `http://localhost:3200`. Set `BASE_URL` only to check another running
environment. The scenarios live in
[the OrganicLever coming-soon Gherkin specs](../../specs/apps/organiclever/www/behaviours/frontend/README.md).

This dedicated E2E project owns no independent corpus. Its `test:e2e` adapter observes the owner
site's public browser boundary; `test:behaviour:coverage` validates it statically. Unit and Integration are omitted because their in-process
and local-resource boundaries belong to the owner application.
