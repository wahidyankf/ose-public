Posted: Sunday, November 29, 2026
Platform: LinkedIn
Window: 2026-11-22 21:04:49 +0700 → 2026-11-29 20:15:00 +0700. 114 commits across nine repositories (ose-public 16, private sibling 62, BeaverNest 10, RHINO 3, HIPPO 6, OSE Rules 5, py-typekit 4, ex-bdd 6, Super Agent 2).

---

OPEN SHARIA ENTERPRISE

Week 53

Highlights: AyoKoding's new web app can now serve its real content, while infrastructure automation expanded across the fleet. BeaverNest gained multiple conversations and photo handling in its source repository, and shared tooling received stronger resource and interface checks.

📚 AyoKoding

The new app now loads the authored corpus into one content tree for pages, navigation, and search. Locale landing pages, browsing, tools, redirects, sitemap, feed, and caching have also landed. This is progress toward parity with the existing site; verification and deployment are still in progress.

🏗️ Infrastructure and FinRegTech

Infrastructure as Code now covers DNS, cloud machines, and network access policies. Cloud infrastructure changes can apply on merge, while stacks that manage the runner itself require a separate trigger. Automated host setup, first-boot provisioning, destructive-change guards, and tighter runner access make fleet changes more repeatable and controlled.

The FinRegTech Phoenix rewrite passed its follow-up checks and the plan was archived. Staging operations now use a guarded operator state directory and vault-backed secrets and inventories. Backup and restore handling was repaired, runtime profiles moved into the infrastructure tree, and obsolete migration and edge steps were retired.

🦫 BeaverNest

The family-only product's repository now supports multiple conversations through a desktop sidebar and phone drawer. Codex chat can accept photos from the library or camera, and backup handling includes photo folders, retention, and restore reporting. Releases now use one stage without Family Chat flags. The chat changes are in the repository; release and model support remain separate follow-up work.

🛠️ Shared tools and practices

HIPPO v0.14.0 adds an optional swap-use warning guard, disabled by default. RHINO, OSE Rules, and ex-bdd updated their pinned HIPPO version. BeaverNest, HIPPO, py-typekit, and ex-bdd adopted standardized gates and behavior bindings.

OSE Rules now specifies reachable chat controls and evidence for scrolling to the newest message; geometry checks cover short and landscape viewports, attachments, messages, and touch targets. Across the repositories, agent guidance now calls for cleaning up dispatched artifacts as work finishes and handing people only steps that need their access, presence, or decision.

🔜 Looking ahead

The next focus is to finish AyoKoding parity and verification, then continue its infrastructure and deployment work. We will keep improving fleet operations and make the BeaverNest changes ready for release.

Insha Allah.

- ose-public: https://github.com/wahidyankf/ose-public
- BeaverNest: https://github.com/wahidyankf/beaver-nest
- Super Agent: https://github.com/wahidyankf/super-agent
- RHINO: https://github.com/wahidyankf/rhino
- Updates: https://www.oseplatform.com/updates/
- Learning: https://www.ayokoding.com
