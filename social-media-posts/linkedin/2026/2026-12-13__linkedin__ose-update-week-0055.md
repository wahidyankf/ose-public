Posted: Sunday, December 13, 2026
Platform: LinkedIn
Window: 2026-12-06 18:48:54 +0700 → 2026-12-13 19:02:04 +0700. 116 commits across nine repositories (ose-public 22, private sibling 64, BeaverNest 8, RHINO 4, HIPPO 4, OSE Rules 3, py-typekit 3, ex-bdd 3, Super Agent 5).

---

OPEN SHARIA ENTERPRISE

Week 55

Highlights: We moved ayokoding.com and oseplatform.com from Vercel to Tencent infrastructure, with replacement apps now live for both sites. Both previous website implementations have been retired from the public repository, and BeaverNest's Family Chat gained photo attachments.

📚 AyoKoding

The Go app now serves AyoKoding's English and Indonesian lessons and learning paths. The teaching content moved intact, and existing redirects remain in place. Prerequisite links also retain the active learning path when the linked course belongs to it. The cutover included checks of public routes and headers.

🌳 OSE public site

The Phoenix LiveView site now serves www.oseplatform.com. It gained the existing site's visual design, theme switcher, and keyboard-accessible search before the previous implementation was retired. Content, search, the updates feed, and page metadata are part of the new site.

🏗️ Delivery and engineering

Scheduled workflows in the public repository test each site before requesting deployment of the tested commit. Activation and further live verification remain ahead.

Across the websites, RHINO, HIPPO, and Super Agent, the code was reorganized around clearer application boundaries and stricter lint checks. These changes aim to make dependencies easier to understand and future changes safer to review.

🦫 BeaverNest

BeaverNest's family-only app adds photos from the library or camera to Family Chat, including photo-only messages. Sending waits for uploads already in progress, while a failed upload keeps the draft available for retry. These changes have landed in the source repository; production release is a separate step.

🔜 Looking ahead

The next focus is to complete and verify the website deployment workflows. We also plan to explore infrastructure consolidation and begin designing internal knowledge and task-management tools, as outlined last week.

Insha Allah.

- ose-public: https://github.com/wahidyankf/ose-public
- BeaverNest: https://github.com/wahidyankf/beaver-nest
- RHINO: https://github.com/wahidyankf/rhino
- HIPPO: https://github.com/wahidyankf/hippo
- Updates: https://www.oseplatform.com/updates/
- Learning: https://www.ayokoding.com
