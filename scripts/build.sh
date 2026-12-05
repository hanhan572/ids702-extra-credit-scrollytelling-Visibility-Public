#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

if ! command -v Rscript >/dev/null 2>&1; then
  echo "Rscript is required. Install R 4.3+ and try again." >&2
  exit 1
fi

Rscript R/prepare_data.R
Rscript R/analyze_data.R
Rscript R/build_figures.R
Rscript tests/validate_data.R

rm -rf _site
mkdir -p _site
cp index.html styles.css _site/
cp -R assets _site/
mkdir -p _site/data
cp -R data/derived _site/data/

echo "Built static site at $PROJECT_ROOT/_site"
