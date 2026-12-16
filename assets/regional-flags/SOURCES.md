# Regional flag images

360 px wide WebP files (flattened on white), one per entry in
`src/data/regionalFlags.ts`. After adding or replacing an image, run
`npm run regional-flags` to refresh `src/data/regionalFlagImages.ts`.

| Files | Source | Licence |
| --- | --- | --- |
| `US-*`, `CA-*`, `AU-*`, `DE-*`, `ES-*`, `GB-*` | [fonttools/region-flags](https://github.com/fonttools/region-flags) (gh-pages branch), drawn from Wikimedia Commons | Public domain (see the project's COPYING) |
| `BR-*` | [redoper1/flags](https://github.com/redoper1/flags) | Public domain |
| Territories (`GI`, `GU`, `PR`, …) | [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons) 3x2 SVGs (already used for country flags) | MIT |
| `AR-E` (Entre Ríos) | Drawn for Terra; source in `src/AR-E.svg` | Same as the app |

Rasterized from the SVGs with sharp at about 720 px, then resized to 360 px
(WebP quality 82).

Not included: Minnesota and Utah (both adopted new flags in 2024 and the
sources still have the old ones), Northern Ireland (no official flag of its
own), and territories that fly their country's flag unchanged (Guadeloupe,
Réunion, Saint Pierre and Miquelon). The Canary Islands appear once, under
Spain.
