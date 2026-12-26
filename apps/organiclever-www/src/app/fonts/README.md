# Fonts

The site self-hosts two latin variable fonts. `../layout.tsx` loads them with `next/font/local`, so the build does
not reach a font service.

- `nunito-latin-wght-normal.woff2`: Nunito, copied unchanged from the `@fontsource-variable/nunito` npm package,
  version 5.2.7. The layout loads weights 400 to 800. License: SIL Open Font License 1.1, text in
  `LICENSE-nunito.txt`.
- `jetbrains-mono-latin-wght-normal.woff2`: JetBrains Mono, copied unchanged from the
  `@fontsource-variable/jetbrains-mono` npm package, version 5.2.8. The layout loads weights 400 to 600. License:
  SIL Open Font License 1.1, text in `LICENSE-jetbrains-mono.txt`.

Each file is the Latin subset of the upstream variable font (`wght` axis, normal style). Its SHA-256 digest is:

- `ba344451eab25b217a165363b1982048a5e5830a0daf36577973955a04cac793` for the Nunito file.
- `18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e` for the JetBrains Mono file.

To update a font, take the new file from the same npm package, replace it, update this list and the `weight` range in
the layout, and run the unit tests and a production build.
