# Locale menu crop (P6S-02): manual crop comparison, not a harness run

The harness run for `locale menu open` could not be executed in this pass: the port 3101 listener left by an earlier
dev-server start (a `next-server` process) stopped answering HTTP and blocks a new old-site dev server, so the harness
cannot start. These numbers come from a separate comparison: both sites opened at the same width, the menu clicked, each
site's `[role="menu"]` box grown by 8 px, and the two PNG crops compared pixel by pixel in the browser.

| Step                                                                                           |          Width | Theme | Locale |        Differing pixels of 13950 |
| ---------------------------------------------------------------------------------------------- | -------------: | ----- | ------ | -------------------------------: |
| before this round (trigger 36 px, items 4 px radius)                                           | 375, 768, 1280 | light | en     | 315 (375), 315 (768), 315 (1280) |
| trigger 32 px, 0.625 rem padding, 0.75 rem radius, globe 1 rem                                 | 375, 768, 1280 | light | en     |                               91 |
| header search pill restyled (outline pill, 1 rem icon, shortcut hint from 64 rem)              | 375, 768, 1280 | light | en     |                               91 |
| open trigger keeps no hover fill; menu left edge rounded to a whole pixel (old floating layer) | 375, 768, 1280 | light | en     |                                0 |

Not measured in this pass: dark theme and the `id` locale at these widths. The harness rerun for all twelve
`locale menu open` cells is pending the release of port 3101.
