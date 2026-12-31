# PropertyTrue monthly market reports

This folder holds the monthly report pipeline and the published JSON.

## Sources

- Zillow Research CSVs
- FHFA House Price Index
- U.S. Census Bureau ACS

Redfin, Realtor.com, and C.A.R. data are excluded.

## Run

```bash
python3 market-data/build_report.py
python3 market-data/build_report.py --refresh
python3 market-data/build_report.py --offline
node scripts/apply-market-reports.mjs
```

`scripts/refresh-market-reports.sh` runs the download, keeps the previous JSON if the download fails, then regenerates the HTML sections.

## Schedule

GitHub Action `.github/workflows/market-reports.yml` runs at 16:00 UTC on the 20th of each month and can also be started manually. After it commits to `main`, Vercel deploys the site.

Every page that shows Zillow data includes “Data Provided by Zillow Group” with a link to Zillow Research. FHFA figures are labeled “Source: FHFA HPI®”. Census figures cite the ACS period.
