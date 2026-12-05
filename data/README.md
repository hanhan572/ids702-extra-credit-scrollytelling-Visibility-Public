# Data handling

`data/source/nc_crashes.csv` is a local working copy of the NCDOT source file used to reproduce the analysis. It is ignored by Git because it contains crash-level identifiers and exact coordinates. The repository does not need to publish it for the static story to work.

`data/private/` contains locally generated cleaned crash-level files and is also ignored.

`data/derived/` contains only aggregated summaries required by the story:

- annual fatal shares and Wilson intervals;
- daylight/nighttime and alcohol-by-lighting summaries;
- county-level counts and fatal shares joined to county FIPS codes;
- a local model summary and interaction test;
- validation results and overview metadata.

The website does not load crash IDs, latitude, longitude, or the raw CSV.

