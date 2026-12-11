# operations — api perspective Gherkin

Operational scenarios for the production server: fail-fast runtime configuration, the GraphQL endpoint being compiled in only where the build enables it, and a bounded shutdown drain. Production-only rules are proven in the integration and unit layers and exempt from the browser and API e2e homes, which run the development build.

## Feature Files

- **[operations.feature](./operations.feature)** — named fail-fast configuration errors, GraphQL compiled per build, bounded shutdown drain
