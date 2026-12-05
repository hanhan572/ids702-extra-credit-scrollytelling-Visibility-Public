# Methodology

## Data source and study population

The underlying data are from the North Carolina Department of Transportation Fatal and Serious Injury Crashes dataset. The group project downloaded the source on November 4, 2026. The study period is January 1, 2016 through December 31, 2025.

The local reconstruction checks the expected 53,917 rows and 32 columns, unique and non-missing crash IDs, no completely duplicated rows, no CSV parsing problems, no date-conversion failures, and the expected date range. The primary analytical sample contains 51,741 records: 14,195 fatal and 37,546 serious-injury crashes.

## Recoding and exclusions

- `fatal = 1` for `Crash_Seve == K`; `fatal = 0` for `Crash_Seve == A`.
- `alcohol`, `speeding`, and `motorcycle` are recorded Y/N indicators recoded to 1/0.
- `Daylight` is coded as daytime.
- `Dark - Lighted Roadway`, `Dark - Roadway Not Lighted`, and `Dark - Unknown Lighting` are coded as nighttime. “Dark - Unknown Lighting” therefore means darkness is recorded but roadway illumination is not specified; it is not the same as an entirely unknown lighting value.
- `Dawn`, `Dusk`, `Other`, and `Unknown` lighting are excluded from the primary day/night comparison: 2,106 dawn/dusk and 70 unknown/other records.
- Vehicle count is retained only when it is a positive integer.
- Dates are parsed after removing the source file's trailing period and year is centered at 2016.

No crash ID or exact latitude/longitude is sent to the website. County-level results are aggregated before publication.

## Descriptive analysis

Annual, lighting, alcohol-by-lighting, vehicle, and county summaries are computed from the same primary sample. Fatal share means `fatal crashes / recorded fatal and serious-injury crashes` within the relevant group. Pointwise 95% Wilson intervals are computed for proportions. These intervals describe binomial sampling uncertainty and do not correct for geographic or temporal dependence.

## Local model refit

The story forest plot is generated from a fresh additive logistic regression refit:

`fatal ~ alcohol + speeding + nighttime + motorcycle + num_vehicles + year_centered + I(year_centered^2) + I(year == 2016)`

The displayed intervals use conventional, unclustered standard errors and are explicitly labeled as such. The refit reproduces the approximate point estimates in the group analysis, including odds ratios of 1.45 for alcohol involvement, 1.62 for speeding, 1.31 for nighttime, 0.77 for motorcycle involvement, and 1.03 per additional vehicle.

The group project's preferred final inference used county-clustered standard errors. Its collaborative interaction tests are attributed in the story and are not presented as an individual re-estimation. The local unclustered likelihood-ratio test for alcohol × nighttime is p = 0.224. This is insufficient evidence that the alcohol association differs by lighting condition; it is not proof that the associations are identical.

## Interpretation boundaries

The dataset excludes less-severe crashes and does not include traffic exposure, so the results do not estimate crash risk per mile, resident, driver, or trip. The observational design does not establish causality. County patterns are descriptive leads for further investigation, not rankings of safety. The model is explanatory rather than a reliable individual-crash prediction system.

