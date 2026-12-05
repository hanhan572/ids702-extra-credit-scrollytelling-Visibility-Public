# Public story data dictionary

The public story uses aggregated files in `data/derived/`. Crash-level variables used during local reconstruction are described below; they are not published in the deployable site.

| Field | Meaning | Public use |
| --- | --- | --- |
| `fatal` | 1 = fatal crash; 0 = serious-injury crash | Aggregated as `fatal_n` and `fatal_share` |
| `alcohol` | 1 = recorded alcohol involvement; 0 = no recorded involvement | Aggregated subgroup label |
| `speeding` | 1 = speed-related crash; 0 = not recorded as speed-related | Model only |
| `motorcycle` | 1 = motorcycle involvement; 0 = no motorcycle involvement | Model only |
| `light_original` | Source lighting category | Used to create `nighttime`; not published row-level |
| `nighttime` | 1 = one of three dark categories; 0 = daylight | Lighting summaries |
| `num_vehicles` | Positive integer vehicle count | Model and local exploratory summary |
| `crash_date` / `year` | Parsed crash date and calendar year | Annual summary |
| `county` | North Carolina county name | County aggregation |
| `fips` | Five-digit North Carolina county FIPS code | Map join |
| `n` | Eligible records in an aggregate group | Denominator |
| `fatal_n` | Fatal records in an aggregate group | Numerator |
| `fatal_share` | `fatal_n / n` | Displayed descriptive proportion |
| `ci_lower`, `ci_upper` | Pointwise 95% Wilson interval bounds | Uncertainty display |
| `small_sample` | `TRUE` when county `n < 100` | Gray map treatment |

The public website does not publish `crash_id`, latitude, longitude, or any crash-level CSV.

