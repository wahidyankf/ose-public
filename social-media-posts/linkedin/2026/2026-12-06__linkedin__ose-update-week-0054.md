Posted: Sunday, December 6, 2026
Platform: LinkedIn
Window: 2026-11-29 20:15:00 +0700 → 2026-12-06 18:48:54 +0700. 108 commits across ose-public (39) and the private sibling (69).

---

OPEN SHARIA ENTERPRISE

Week 54

Highlights: AyoKoding's replacement made progress on design parity and real-content testing. A new OSE public-site implementation landed, while work on hosts and agent tooling continued across the repositories.

📚 AyoKoding

The new app now more closely matches the existing site's learning pages, navigation, tools, and reading experience. Automated checks compare routes and visual designs, while browser scenarios exercise real lessons and learning paths. The first round of manual, usability, and design testing also led to fixes for search, navigation, accessibility, and localized pages.

This work is in the repository; the existing app still serves ayokoding.com. Deployment and cutover remain ahead.

🌳 OSE public site

A new implementation of the OSE website has landed in Elixir and Phoenix LiveView, with content, search, and a GraphQL interface. Using one stack for both the frontend and backend is intended to simplify the infrastructure. The new app includes behavior specifications and browser tests. The existing site remains the reference implementation, and the new app has not been deployed.

🏗️ Infrastructure

With infrastructure fully defined as code, our current setup supports parallel work across machines without storing infrastructure or platform credentials on those machines.

The AyoKoding host gained an application release controller and tighter access controls. Host provisioning and first-boot handling also progressed, including cleanup of temporary machines. A separate host was added to the infrastructure configuration for the new OSE site; the application has not been cut over.

🦫 BeaverNest

The repository now includes a fix for a chat stall caused by database contention. It also resolves two intermittent integration test failures. Production release is a separate step.

🛠️ Shared tools and practices

Agent adapters are now generated locally on each machine, with local settings and context kept out of tracked files. The repositories also adopted a dedicated plan delivery agent and clearer dispatch guidance. RHINO v0.20.0 includes the local adapter and context features.

🔜 Looking ahead

Next week, we aim to complete the migration of ayokoding.com and oseplatform.com from Vercel to Cloudflare. Our internal tools, including CI runners, egress, and monitoring, currently run across many VMs, and their resource use is not yet optimal. We plan to try k3s to explore consolidation and better resource utilization.

We also plan to begin designing OSE Platform features, starting with internal knowledge and task management. These tools will help organize context that belongs outside repositories and support more scalable agentic workflows.

Insha Allah.

- ose-public: https://github.com/wahidyankf/ose-public
- BeaverNest: https://github.com/wahidyankf/beaver-nest
- RHINO: https://github.com/wahidyankf/rhino
- Updates: https://www.oseplatform.com/updates/
- Learning: https://www.ayokoding.com
