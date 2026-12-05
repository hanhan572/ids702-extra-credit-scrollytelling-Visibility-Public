#!/usr/bin/env Rscript

# Reconstruct the IDS702 analytical sample from the NCDOT crash CSV.
# Crash-level data are written only to data/private/; the public story uses
# aggregated summaries generated downstream.

suppressPackageStartupMessages({
  library(dplyr)
  library(lubridate)
  library(readr)
  library(stringr)
  library(tidyr)
})

source_path <- Sys.getenv("IDS702_RAW_DATA", "data/source/nc_crashes.csv")
if (!file.exists(source_path)) {
  stop("Raw data not found. Copy nc_crashes.csv to data/source/ or set IDS702_RAW_DATA.")
}

dir.create("data/private", recursive = TRUE, showWarnings = FALSE)
dir.create("data/derived", recursive = TRUE, showWarnings = FALSE)

crashes_raw <- read_csv(
  source_path,
  show_col_types = FALSE,
  progress = FALSE,
  name_repair = "unique"
)

recode_binary <- function(x) {
  case_when(
    str_trim(as.character(x)) == "Y" ~ 1L,
    str_trim(as.character(x)) == "N" ~ 0L,
    TRUE ~ NA_integer_
  )
}

date_clean <- mdy(str_remove(str_trim(as.character(crashes_raw$Date)), "\\.$"), quiet = TRUE)

crashes_clean <- crashes_raw |>
  transmute(
    crash_id = as.character(Crash_ID),
    fatal = case_when(Crash_Seve == "K" ~ 1L, Crash_Seve == "A" ~ 0L, TRUE ~ NA_integer_),
    alcohol = recode_binary(Alcohol_Re),
    speeding = recode_binary(Speed_Rela),
    motorcycle = recode_binary(Motorcycle),
    light_original = str_trim(as.character(Light_Cond)),
    nighttime = case_when(
      light_original == "Daylight" ~ 0L,
      light_original %in% c("Dark - Lighted Roadway", "Dark - Roadway Not Lighted", "Dark - Unknown Lighting") ~ 1L,
      TRUE ~ NA_integer_
    ),
    num_vehicles = suppressWarnings(as.numeric(Num_Vehicl)),
    crash_date = date_clean,
    year = year(crash_date),
    year_centered = year - 2016,
    weather = as.character(Weather),
    road_condition = as.character(Road_Condi),
    crash_type = as.character(Crash_Type),
    county = as.character(County_Nam),
    day_of_week = as.character(Day_of_Wee),
    weekend = case_when(
      Day_of_Wee %in% c("Saturday", "Sunday") ~ 1L,
      Day_of_Wee %in% c("Monday", "Tuesday", "Wednesday", "Thursday", "Friday") ~ 0L,
      TRUE ~ NA_integer_
    ),
    unbelted = recode_binary(Unbelted_D),
    heavy_truck = recode_binary(Heavy_Truc),
    num_non_motorists = suppressWarnings(as.numeric(Num_Non_Mo)),
    longitude = suppressWarnings(as.numeric(Longitude)),
    latitude = suppressWarnings(as.numeric(Latitude))
  ) |>
  mutate(
    num_vehicles = if_else(is.finite(num_vehicles) & num_vehicles >= 1 & num_vehicles == floor(num_vehicles), num_vehicles, NA_real_),
    year_centered = if_else(year %in% 2016:2025, as.numeric(year_centered), NA_real_)
  )

primary_variables <- c("fatal", "alcohol", "speeding", "nighttime", "motorcycle", "num_vehicles", "year_centered")
analysis_data <- crashes_clean |> drop_na(all_of(primary_variables))

write_csv(crashes_clean, "data/private/crashes_clean.csv", na = "")
write_csv(analysis_data, "data/private/analysis_data.csv", na = "")

exclusion_summary <- tibble(
  exclusion = c("Dawn or dusk", "Unknown or other lighting", "Additional primary-variable exclusions", "Primary analytical sample"),
  n = c(
    sum(crashes_clean$light_original %in% c("Dawn", "Dusk"), na.rm = TRUE),
    sum(crashes_clean$light_original %in% c("Unknown", "Other"), na.rm = TRUE),
    nrow(crashes_raw) - nrow(analysis_data) - sum(crashes_clean$light_original %in% c("Dawn", "Dusk", "Unknown", "Other"), na.rm = TRUE),
    nrow(analysis_data)
  )
)
write_csv(exclusion_summary, "data/derived/sample_flow.csv")

check <- function(metric, observed, expected, status = observed == expected) {
  tibble(metric = metric, observed = as.character(observed), expected = as.character(expected), status = if_else(status, "PASS", "FAIL"))
}

checks <- bind_rows(
  check("raw rows", nrow(crashes_raw), 53917),
  check("raw columns", ncol(crashes_raw), 32),
  check("unique non-missing crash IDs", n_distinct(crashes_raw$Crash_ID, na.rm = TRUE), 53917),
  check("missing crash IDs", sum(is.na(crashes_raw$Crash_ID)), 0),
  check("duplicated crash IDs", sum(duplicated(crashes_raw$Crash_ID) & !is.na(crashes_raw$Crash_ID)), 0),
  check("completely duplicated rows", sum(duplicated(crashes_raw)), 0),
  check("CSV parsing problems", nrow(problems(crashes_raw)), 0),
  check("date conversion failures", sum(is.na(date_clean) & !is.na(crashes_raw$Date)), 0),
  check("date minimum", as.character(min(date_clean, na.rm = TRUE)), "2016-01-01"),
  check("date maximum", as.character(max(date_clean, na.rm = TRUE)), "2025-12-31"),
  check("primary analytical rows", nrow(analysis_data), 51741),
  check("primary fatal rows", sum(analysis_data$fatal == 1), 14195),
  check("primary serious-injury rows", sum(analysis_data$fatal == 0), 37546),
  check("primary exclusions", nrow(crashes_raw) - nrow(analysis_data), 2176),
  check("year-centering transformation", all(analysis_data$year_centered == analysis_data$year - 2016), TRUE),
  check("valid fatal coding", all(analysis_data$fatal %in% c(0, 1)), TRUE),
  check("valid binary predictors", all(unlist(analysis_data[c("alcohol", "speeding", "nighttime", "motorcycle")]) %in% c(0, 1)), TRUE),
  check("valid vehicle counts", all(analysis_data$num_vehicles >= 1 & analysis_data$num_vehicles == floor(analysis_data$num_vehicles)), TRUE),
  check("primary missingness", sum(is.na(analysis_data[primary_variables])), 0)
)
write_csv(checks, "data/derived/validation_results.csv")

if (any(checks$status == "FAIL")) {
  print(checks |> filter(status == "FAIL"))
  stop("One or more data reconstruction checks failed.")
}

message(sprintf("Prepared %s raw records and %s primary analytical records.", nrow(crashes_raw), nrow(analysis_data)))

