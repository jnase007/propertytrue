#!/usr/bin/env bash
# Rebuild monthly market JSON, keep last month if a download fails, then render pages.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if python3 market-data/build_report.py --refresh; then
  echo "Market data refresh succeeded."
else
  echo "Market data refresh failed. Keeping the previous month's JSON."
fi

python3 scripts/build-community-inputs.py
node scripts/apply-market-reports.mjs
node scripts/refresh-sitemap-lastmod.mjs
node scripts/update-market-llms.mjs
