#!/usr/bin/env Rscript

checks <- read.csv("data/derived/validation_results.csv", stringsAsFactors = FALSE)
failed <- subset(checks, status != "PASS")
if (nrow(failed) > 0) {
  print(failed)
  stop("Validation test failed.")
}
cat(sprintf("PASS: %d validation checks\n", nrow(checks)))

