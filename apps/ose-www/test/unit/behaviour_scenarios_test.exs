# Scenarios the unit level runs through ExBdd. Each comment is one binding: the rhino behaviour-coverage gate reads
# these comments, and OseWeb.Test.Behaviour runs exactly the scenarios they name. Step definitions live in
# test/unit/behaviour/steps/.

# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed response is cacheable

# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The sitemap and robots responses are cacheable

# @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: Static assets carry a cache lifetime

# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: The about page shows a breadcrumb that starts at Home
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows a breadcrumb through Updates
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: Pages show a reading time in whole minutes
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows its date in long form
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows its tags as badges
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: An update page links to the previous and next updates
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: The updates listing is titled Project Updates with an introduction
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: The table of contents lists the second to fourth level headings
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: Every table of contents link points to a heading anchor on the page
# @scenario specs/apps/ose/www/behaviours/frontend/content-pages/content-page-chrome.feature: A page without second to fourth level headings has no table of contents

# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The About page renders at /about with its title and content
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The Updates page lists the published updates newest first
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Opening an unknown update URL returns 404
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Retrieve a page by slug
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Updates are listed newest first
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Each update shows title, date, summary, and tags
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Draft pages are excluded from listings
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Non-existent slug returns null
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Setting OSE_WEB_SHOW_DRAFTS to true includes draft pages in listings

# @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: Mermaid diagrams render as pictures on the About page

# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Content is compiled into the build from the site content directory
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Section index files are not published as updates
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Headings in a page carry anchor ids
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: A heading whose text ends in a hash keeps the hash
# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Apostrophes in page text stay ASCII as on the reference site

# @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Health endpoint returns ok status
# @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Readiness answers ready once the about page and an update are loaded
# @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Readiness answers unavailable while no content is loaded
# @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Readiness names the commit the image was built from
# @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Unavailable readiness also names the commit the image was built from
# @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Readiness sends no revision header when no commit was built into the image

# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The landing page is served at / with the site title
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: Hero shows the title and mission description
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: Hero links to About and to GitHub
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The hero shows the platform tagline
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The hero describes the platform mission in full
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The landing page explains why the platform is open source
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The landing page notes that the platform is in pre-alpha development
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The landing page offers GitHub and RSS feed icon links with accessible names
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The header links to Updates, About, Documentation, and GitHub
# @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The footer shows the copyright line and the AyoKoding link

# @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: The header offers a theme toggle
# @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen dark theme persists across reload

# @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/site-header.feature: Every header link is visible on a phone-width screen

# @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: The header search button opens the search dialog
# @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: The Cmd K shortcut opens the search dialog
# @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: Escape closes the search dialog
# @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: The dialog says when nothing matches

# @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/site-header.feature: The search button and theme toggle stay on screen on a phone-width screen

# @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Booting production without a secret key base fails with a named error
# @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Booting production with an invalid port fails with a named error
# @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Booting production with a site URL that has a path fails with a named error
# @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: The GraphQL endpoint is compiled in only where the build enables it
# @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Shutdown gives in-flight requests a bounded drain window

# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The About page shows each heading once

# @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: A trailing slash on a page URL redirects to the bare URL
# @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: A trailing slash on an update URL redirects to the bare URL
# @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: The canonical link names the bare URL of the page
# @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: An unknown page renders the message inside the site layout

# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed channel is titled OSE Platform Updates and links to the updates page
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed describes its channel as the reference feed does
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed lists an item for every update
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Every feed link is on the canonical host
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: RSS feed entries contain required fields
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item links and guids keep the trailing slash of the reference feed
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item descriptions carry the full update summary
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed dates use the reference GMT format
# @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed is served as application/xml like the reference feed

# @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint returns a title, slug, excerpt, and href for each match
# @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint answers an empty list for a blank query

# @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: Typing in the dialog lists matching pages as links

# @scenario specs/apps/ose/www/behaviours/frontend/search/search-page.feature: The search page returns matching results
# @scenario specs/apps/ose/www/behaviours/frontend/search/search-page.feature: The search page shows no results for unknown terms

# @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search returns matching results
# @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search with no matches returns empty results
# @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search results respect the limit parameter

# @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Pages carry the security headers
# @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Feed, sitemap, robots, and health responses carry the security headers
# @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Unknown URLs carry the security headers
# @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Static assets carry the security headers

# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap contains all public pages
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Robots.txt allows all crawlers
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The sitemap lists the updates listing page
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap update entries carry last-modified dates
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap URLs have no trailing slash
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Each page title ends with the site name
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The home page meta description describes the platform
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The about page meta description comes from its summary
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The updates listing has its own meta description
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: An update page meta description comes from its summary
# @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: A page without its own description uses the site description

# @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Content compiled into the build is served without re-reading the content directory

# @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: The week-38 update image is served
# @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: The favicon is served
# @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: The mermaid script is served from the site origin

# @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen light theme overrides a dark system colour scheme and persists across reload
# @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A visitor without a saved choice follows the system colour scheme

# @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: Arrow keys move through the results and Enter opens the chosen page

OseWeb.Test.Behaviour.compile_level!("unit", __ENV__.file)
