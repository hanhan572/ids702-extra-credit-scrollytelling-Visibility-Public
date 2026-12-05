# After Dark: North Carolina severe-crash patterns

This repository contains Yihan Wang's individual IDS702 extra-credit data story for the CAUSE Student Data Scrollytelling Contest. It is an independent project that reuses the group's NCDOT crash-data foundation while adding a distinct editorial narrative, aggregated county visualization, interactive scroll sequences, and a local reproducible model refit.

## Current status

- The local site builds successfully on December 5, 2026.
- The source CSV is present locally under `data/source/` but is ignored by Git so that crash-level records are not accidentally published.
- The public-facing site contains only aggregated data, figures, map geometry, and presentation code. It does not load crash IDs or exact crash coordinates.
- No public deployment, public repository, or competition submission has been made.
- Verified contest requirements and unresolved questions are recorded in [`docs/contest_requirements.md`](docs/contest_requirements.md).

## Requirements

The tested environment uses R 4.6.1 and Node.js 22.23.4. The R packages used by the pipeline are `dplyr`, `ggplot2`, `jsonlite`, `lubridate`, `readr`, `scales`, `stringr`, and `tidyr`. Quarto, Closeread, `sf`, and `maps` were not installed in the environment, so the project uses the permitted static HTML fallback with local D3 and TopoJSON assets.

## Rebuild the data and site

From the project root:

```bash
./scripts/build.sh
```

The build:

1. Reads `data/source/nc_crashes.csv` or the path in `IDS702_RAW_DATA`.
2. Reconstructs the cleaned data and primary analytical sample in ignored `data/private/`.
3. Writes only aggregated story inputs to `data/derived/`.
4. Runs 25 data validation checks.
5. Creates print-friendly R figures in `assets/figures/`.
6. Copies the deployable site to `_site/`.

If the raw file is not already present, place an authorized copy at `data/source/nc_crashes.csv` or run:

```bash
IDS702_RAW_DATA=/absolute/path/to/nc_crashes.csv ./scripts/build.sh
```

## Preview locally

Use a local HTTP server so that the browser can load the generated CSV and JSON assets:

```bash
python3 -m http.server 8765 --directory _site
```

Then open <http://127.0.0.1:8765/>. Do not open `index.html` directly with `file://` because browser security rules can block local data requests.

## Story and statistical scope

The denominator is recorded fatal and serious-injury crashes in the relevant group. The primary sample contains 51,741 records: 14,195 fatal and 37,546 serious-injury crashes. Daylight is compared with the three dark lighting categories; dawn, dusk, other, and unknown lighting account for 2,176 exclusions. The story reports descriptive fatal shares, pointwise Wilson intervals, county aggregates, and a local additive logistic regression refit. It does not make causal, exposure-adjusted, or individual-risk claims.

See [`docs/methodology.md`](docs/methodology.md) for the analytical decisions and [`docs/quality_assurance.md`](docs/quality_assurance.md) for executed tests.

