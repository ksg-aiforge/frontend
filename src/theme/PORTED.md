# Values ported from Dealmate

Values only, re-typed; no component code copied. Source repo: `ksg/dealmate/application`.

| Value | Where used | Dealmate source |
|---|---|---|
| `--action-size: 36px` | icon buttons, header actions | `libs/shared-components/src/lib/theme-provider/tokens.ts` (`DEALMATE_LAYOUT.actionSize`) |
| `--row-height: 46px` | dense table rows | `libs/shared-components/src/lib/table/components/row/row.module.css` (compact density) |
| `--header-height: 36px` | context row / header | `libs/shared-components/src/lib/common-layout/context-row/context-row.module.css` |
| Tag high: bg `#fceeeb`, text `#b3473a` | priority tags | `.../theme-provider/tokens.ts` (`DEALMATE_EXTRA.dangerTagBg/Text`) |
| Tag medium: bg `#fdf4dc`, text `#98680a` | priority tags | same (`warnBg`, `warnText`) |
| Tag low: bg `#eaf4e4`, text `#3e7d34` | priority tags | same (`okTagBg/Text`) |
| Tag pending: bg `#efefeb`, text `#5a5d54` | priority tags | not in Dealmate as a tag; chosen from its neutrals `surface[3]` / `ink[4]` in `tokens.ts` |
| Tab: weight bold, underline 3px, offset 4px | tabs | `tokens.ts` (`tabUnderlineThickness`, `underlineOffset`), `libs/shared-components/src/lib/tabs/tabs.module.css` |
| Link: underline 1px, offset 4px | links | `tokens.ts` (`linkUnderlineThickness`, `underlineOffset`), `.../pseudo-link/pseudo-link.module.css` |
| Active tab / accent `#c8f24a` | tab indicator color | `tokens.ts` (`accent[5]`) |
| Ink `#13140f`, muted `#8c8f86`, line `#e3e3de`, page `#edeeea` | text, borders, background | `tokens.ts` (`ink[9]`, `ink[3]`, `line[3]`, `surface[4]`) |
| Font sizes 12 / 13.5 / 14.5 / 17 px; radii 5 / 10 / 14 / 16 / 20 px | typography, shape | `.../theme-provider/theme.ts` |
| Focus ring: 2px solid ink, offset 2px | focus | `.../theme-provider/global.css`, `cssVariableResolver.ts` |
| Font Onest | all text | Dealmate self-hosts `Onest-*.woff2` (`global.css`, `apps/dealmate/pages/_document.tsx`) |

`src/theme/tabs.module.css` (commit 588504c) re-types the tab style values listed above (bold weight, 3 px underline, 4 px offset, accent `#c8f24a`).

## Deviations

- Onest is not in `next/font/google` for Next 13.4.1, so the font comes from the npm package
  `@fontsource-variable/onest` (bundled, offline-safe, cyrillic included). Its family name is
  `Onest Variable`; the theme font stack lists it first.
