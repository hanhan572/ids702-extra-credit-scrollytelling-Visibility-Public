#!/usr/bin/env Rscript

# Create story-specific aggregates and a transparent local model refit.

suppressPackageStartupMessages({
  library(dplyr)
  library(readr)
  library(tidyr)
  library(jsonlite)
})

dir.create("data/derived", recursive = TRUE, showWarnings = FALSE)
analysis_data <- read_csv("data/private/analysis_data.csv", show_col_types = FALSE, progress = FALSE)
cleaned_data <- read_csv("data/private/crashes_clean.csv", show_col_types = FALSE, progress = FALSE)

wilson <- function(x, n, z = 1.96) {
  p <- x / n
  denom <- 1 + z^2 / n
  centre <- (p + z^2 / (2 * n)) / denom
  half <- z * sqrt((p * (1 - p) + z^2 / (4 * n)) / n) / denom
  c(lower = max(0, centre - half), upper = min(1, centre + half))
}

summarise_binomial <- function(data, group_vars) {
  data |>
    group_by(across(all_of(group_vars))) |>
    summarise(n = n(), fatal_n = sum(fatal), fatal_share = fatal_n / n, ci = list(wilson(fatal_n, n)), .groups = "drop") |>
    mutate(ci_lower = vapply(ci, `[[`, numeric(1), "lower"), ci_upper = vapply(ci, `[[`, numeric(1), "upper")) |>
    select(-ci)
}

annual <- summarise_binomial(analysis_data, "year") |>
  mutate(year = as.integer(year), label = sprintf("%d", year)) |>
  arrange(year)
write_csv(annual, "data/derived/annual_summary.csv")

lighting <- summarise_binomial(analysis_data, "nighttime") |>
  mutate(lighting = if_else(nighttime == 1, "Nighttime", "Daytime")) |>
  select(lighting, nighttime, everything())
write_csv(lighting, "data/derived/lighting_summary.csv")

alcohol_lighting <- summarise_binomial(analysis_data, c("alcohol", "nighttime")) |>
  mutate(
    lighting = if_else(nighttime == 1, "Nighttime", "Daytime"),
    alcohol_status = if_else(alcohol == 1, "Alcohol involved", "No recorded alcohol involvement"),
    group_label = paste(alcohol_status, lighting, sep = " · ")
  ) |>
  arrange(nighttime, alcohol)
write_csv(alcohol_lighting, "data/derived/alcohol_lighting_summary.csv")

vehicle <- analysis_data |>
  mutate(vehicle_group = if_else(num_vehicles >= 5, "5+", as.character(as.integer(num_vehicles)))) |>
  summarise_binomial("vehicle_group") |>
  mutate(vehicle_group = factor(vehicle_group, levels = c("1", "2", "3", "4", "5+"))) |>
  arrange(vehicle_group) |>
  mutate(vehicle_group = as.character(vehicle_group))
write_csv(vehicle, "data/derived/vehicle_summary.csv")

normalise_county <- function(x) gsub("[^a-z]", "", tolower(x))
county_names <- c(
  "Alamance", "Alexander", "Alleghany", "Anson", "Ashe", "Avery", "Beaufort", "Bertie", "Bladen", "Brunswick",
  "Buncombe", "Burke", "Cabarrus", "Caldwell", "Camden", "Carteret", "Caswell", "Catawba", "Chatham", "Cherokee",
  "Chowan", "Clay", "Cleveland", "Columbus", "Craven", "Cumberland", "Currituck", "Dare", "Davidson", "Davie",
  "Duplin", "Durham", "Edgecombe", "Forsyth", "Franklin", "Gaston", "Gates", "Graham", "Granville", "Greene",
  "Guilford", "Halifax", "Harnett", "Haywood", "Henderson", "Hertford", "Hoke", "Hyde", "Iredell", "Jackson",
  "Johnston", "Jones", "Lee", "Lenoir", "Lincoln", "Macon", "Madison", "Martin", "McDowell", "Mecklenburg",
  "Mitchell", "Montgomery", "Moore", "Nash", "New Hanover", "Northampton", "Onslow", "Orange", "Pamlico", "Pasquotank",
  "Pender", "Perquimans", "Person", "Pitt", "Polk", "Randolph", "Richmond", "Robeson", "Rockingham", "Rowan",
  "Rutherford", "Sampson", "Scotland", "Stanly", "Stokes", "Surry", "Swain", "Transylvania", "Tyrrell", "Union",
  "Vance", "Wake", "Warren", "Washington", "Watauga", "Wayne", "Wilkes", "Wilson", "Yadkin", "Yancey"
)
county_fips <- tibble(county_standard = county_names, county_key = normalise_county(county_names), fips = sprintf("37%03d", seq(1, 199, by = 2)))
write_csv(county_fips, "data/derived/nc_county_fips.csv")

county_summary <- summarise_binomial(analysis_data, "county") |>
  mutate(county_key = normalise_county(county)) |>
  left_join(county_fips, by = "county_key") |>
  mutate(county = coalesce(county_standard, county), fips = as.character(fips), small_sample = n < 100) |>
  select(fips, county, n, fatal_n, fatal_share, ci_lower, ci_upper, small_sample) |>
  arrange(county)
write_csv(county_summary, "data/derived/county_summary.csv")
if (any(is.na(county_summary$fips))) stop("County-to-FIPS join failed for one or more counties.")

# Fresh local additive logistic refit on the same primary sample. This is not
# presented as the group's county-clustered inference.
additive_model <- glm(
  fatal ~ alcohol + speeding + nighttime + motorcycle + num_vehicles + year_centered + I(year_centered^2) + I(year == 2016),
  data = analysis_data,
  family = binomial()
)
interaction_model <- glm(
  fatal ~ alcohol * nighttime + speeding + motorcycle + num_vehicles + year_centered + I(year_centered^2) + I(year == 2016),
  data = analysis_data,
  family = binomial()
)

coefs <- summary(additive_model)$coefficients
terms <- c("alcohol", "speeding", "nighttime", "motorcycle", "num_vehicles")
pretty_terms <- c(alcohol = "Alcohol involvement", speeding = "Speeding", nighttime = "Nighttime", motorcycle = "Motorcycle involvement", num_vehicles = "Vehicle count")
beta <- coefs[terms, "Estimate"]
se <- coefs[terms, "Std. Error"]
model_summary <- tibble(
  term = terms,
  label = unname(pretty_terms[terms]),
  estimate = beta,
  std_error = se,
  odds_ratio = exp(beta),
  ci_lower = exp(beta - 1.96 * se),
  ci_upper = exp(beta + 1.96 * se),
  p_value = coefs[terms, "Pr(>|z|)"],
  estimate_source = "Local additive logistic refit; conventional (unclustered) standard errors"
)
write_csv(model_summary, "data/derived/model_summary.csv")

interaction_p <- anova(additive_model, interaction_model, test = "LRT")[2, "Pr(>Chi)"][[1]]
write_csv(tibble(
  comparison = "Alcohol × nighttime interaction likelihood-ratio test",
  p_value = interaction_p,
  interpretation = "This local unclustered test does not establish a different alcohol association by lighting condition."
), "data/derived/interaction_test.csv")

overview <- list(
  n_total = nrow(analysis_data),
  n_fatal = sum(analysis_data$fatal),
  n_serious_injury = sum(analysis_data$fatal == 0),
  fatal_share = mean(analysis_data$fatal),
  n_alcohol = sum(analysis_data$alcohol == 1),
  n_nighttime = sum(analysis_data$nighttime == 1),
  n_daytime = sum(analysis_data$nighttime == 0),
  daylight_share = lighting$fatal_share[lighting$lighting == "Daytime"],
  nighttime_share = lighting$fatal_share[lighting$lighting == "Nighttime"],
  nighttime_gap_pp = 100 * (lighting$fatal_share[lighting$lighting == "Nighttime"] - lighting$fatal_share[lighting$lighting == "Daytime"]),
  interaction_p = interaction_p,
  model_note = "Adjusted estimates are a local additive logistic refit. The course group's final inference used county-clustered standard errors and is separately attributed in the methodology notes."
)
write(toJSON(overview, auto_unbox = TRUE, pretty = TRUE), "data/derived/overview.json")

checks <- read_csv("data/derived/validation_results.csv", show_col_types = FALSE)
all_props <- c(county_summary$fatal_share, annual$fatal_share, alcohol_lighting$fatal_share)
all_ci <- c(annual$ci_lower, annual$ci_upper, county_summary$ci_lower, county_summary$ci_upper)
aggregate_checks <- tibble(
  metric = c("lighting subgroup total", "annual totals", "county total", "county join duplicates", "valid proportions", "valid confidence intervals"),
  observed = c(as.character(sum(lighting$n)), as.character(sum(annual$n)), as.character(sum(county_summary$n)), as.character(sum(duplicated(county_summary$fips))), as.character(all(all_props >= 0 & all_props <= 1)), as.character(all(all_ci >= 0 & all_ci <= 1))),
  expected = c("51741", "51741", "51741", "0", "TRUE", "TRUE"),
  status = c(if_else(sum(lighting$n) == nrow(analysis_data), "PASS", "FAIL"), if_else(sum(annual$n) == nrow(analysis_data), "PASS", "FAIL"), if_else(sum(county_summary$n) == nrow(analysis_data), "PASS", "FAIL"), if_else(sum(duplicated(county_summary$fips)) == 0, "PASS", "FAIL"), if_else(all(all_props >= 0 & all_props <= 1), "PASS", "FAIL"), if_else(all(all_ci >= 0 & all_ci <= 1), "PASS", "FAIL"))
)
write_csv(bind_rows(checks, aggregate_checks), "data/derived/validation_results.csv")
if (any(bind_rows(checks, aggregate_checks)$status == "FAIL")) stop("One or more aggregate checks failed.")

message("Story aggregates and local model summaries written to data/derived/.")
