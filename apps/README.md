# Applications

`apps/` contains the products, services, command-line tools, and end-to-end test projects that can be built and run from this workspace. Start with the product or capability you need; each app README has its local requirements and commands.

## Product map

| If you are working on               | Start here                                       | Purpose                                                                  |
| ----------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------ |
| OSE's public presence               | [ose-www](./ose-www/README.md)                   | Public website for Open Sharia Enterprise and its updates.               |
| AyoKoding                           | [ayokoding-www](./ayokoding-www/README.md)       | Educational content platform.                                            |
| AyoKoding (Go rewrite, in progress) | [ayokoding-web](./ayokoding-web/README.md)       | Server-rendered Go + htmx sibling of the content platform.               |
| OrganicLever's public presence      | [organiclever-www](./organiclever-www/README.md) | Static coming-soon placeholder while the OrganicLever product is paused. |

## Tools

| Tool                                       | Purpose                                                    |
| ------------------------------------------ | ---------------------------------------------------------- |
| [ayokoding-cli](./ayokoding-cli/README.md) | Check AyoKoding course code examples in pinned containers. |

## End-to-end tests

End-to-end projects keep browser and API behaviour separate from the application they exercise. Use the app README for prerequisites, then run the matching project's `test:e2e` target.

| Product or service          | Browser tests                                                  | API tests                                                |
| --------------------------- | -------------------------------------------------------------- | -------------------------------------------------------- |
| OSE public website          | [ose-www-fe-e2e](./ose-www-fe-e2e/)                            | [ose-www-be-e2e](./ose-www-be-e2e/)                      |
| AyoKoding                   | [ayokoding-www-fe-e2e](./ayokoding-www-fe-e2e/)                | [ayokoding-www-be-e2e](./ayokoding-www-be-e2e/)          |
| AyoKoding (Go rewrite)      | [ayokoding-web-fe-e2e](./ayokoding-web-fe-e2e/README.md)       | [ayokoding-web-be-e2e](./ayokoding-web-be-e2e/README.md) |
| OrganicLever public website | [organiclever-www-fe-e2e](./organiclever-www-fe-e2e/README.md) | Not applicable; the site has no backend public boundary  |

## Work with an app

Run Nx targets from the workspace root. Replace `ose-www` with the project you chose above:

```bash
./hippo run --class service --resource-tier standard --disk-path . -- npm exec nx -- dev ose-www
./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ose-www:test:quick
./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec nx -- build ose-www
```

Each project declares its available targets in `project.json`. Use
`./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- show project <project-name>` to
inspect them, and follow the app README for app-specific setup.

## Structure and boundaries

Apps are independently runnable projects. They can use shared code from [`libs/`](../libs/README.md), but they do not import one another. App names make their role clear:

- `[domain]-www` is a public website.
- `[domain]-app-web` is a product web client.
- `[domain]-app` is an approved future-multiplatform product client (none in this workspace today).
- `[domain]-be` is a product backend.
- `*-e2e` is an end-to-end test project for a named surface.

For the workspace-wide structure and standard targets, see the [monorepo structure reference](../docs/reference/monorepo-structure.md) and [Nx targets reference](../repo-governance/development/infra/nx-targets.md). To create a new app, follow [Add a new app](../docs/how-to/add-new-app.md).
