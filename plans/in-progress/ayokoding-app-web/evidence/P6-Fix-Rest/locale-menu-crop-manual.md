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

## Second round: dark theme (manual crop, tolerance 1, the harness's DESIGN_PARITY_TOLERANCE)

The crop probe reproduces the harness steps (no-motion stylesheet, fonts ready, open wait, animations finished) on
port 3101 (old) and a fresh build of the new binary. A harness run of all twelve `locale menu open` cells passed (12
passed) before this round but reported 0.010967 at en 768 and en 1280 in dark (one region); the cause was the header
search control's light-theme fill showing at its bottom edge in dark mode (old: `oklab(0.279 … / 0.3)` fill,
`rgb(30 41 59)` border, `rgb(148 163 184)` text; new before the fix: light `lab(98.86…)` fill).

| Width | Theme | Locale |           Differing pixels of 13950 (tolerance 1) |
| ----: | ----- | ------ | ------------------------------------------------: |
|   375 | light | en     |                                                 0 |
|   768 | light | en     |                                                 0 |
|  1280 | light | en     |                                                 0 |
|   375 | dark  | en     | 0 (after the mobile dark override; before it 169) |
|   768 | dark  | en     |                            0 (before the fix 152) |
|  1280 | dark  | en     |                            0 (before the fix 152) |

Not measured in this round: the `id` locale at each width. The harness rerun of all twelve cells is pending the release
of ports 3101 and 3191.
