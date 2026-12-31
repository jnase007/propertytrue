#!/usr/bin/env python3
"""Download public Zillow ZHVF, Census ACS, and CAASPP inputs for the Community Score.

Writes market-data/community-inputs.json. If a download fails, the previous file is kept.
"""
import csv, io, json, subprocess, sys, zipfile
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "market-data"
OUT = DATA / "community-inputs.json"
TZ = ZoneInfo("America/Los_Angeles")

# Districts whose published CAASPP results are used for each city.
# Split cities list every district included in the average.
CITY_DISTRICTS = {
    "Seal Beach": ["Los Alamitos Unified"],
    "Huntington Beach": ["Huntington Beach City Elementary", "Huntington Beach Union High"],
    "Costa Mesa": ["Newport-Mesa Unified"],
    "Newport Beach": ["Newport-Mesa Unified"],
    "Corona del Mar": ["Newport-Mesa Unified"],
    "Laguna Beach": ["Laguna Beach Unified"],
    "Dana Point": ["Capistrano Unified"],
    "San Clemente": ["Capistrano Unified"],
    "Laguna Niguel": ["Capistrano Unified"],
    "Laguna Hills": ["Saddleback Valley Unified"],
    "Aliso Viejo": ["Capistrano Unified"],
    "Lake Forest": ["Saddleback Valley Unified"],
    "Mission Viejo": ["Saddleback Valley Unified"],
    "Rancho Santa Margarita": ["Saddleback Valley Unified"],
    "San Juan Capistrano": ["Capistrano Unified"],
    "Irvine": ["Irvine Unified"],
    "Tustin": ["Tustin Unified"],
    "Santa Ana": ["Santa Ana Unified"],
    "Orange": ["Orange Unified"],
    "Fountain Valley": ["Fountain Valley Elementary", "Huntington Beach Union High"],
    "Garden Grove": ["Garden Grove Unified"],
    "Westminster": ["Westminster", "Huntington Beach Union High"],
    "Villa Park": ["Orange Unified"],
    "Anaheim": ["Anaheim Elementary", "Anaheim Union High"],
    "Fullerton": ["Fullerton Elementary", "Fullerton Joint Union High"],
    "Brea": ["Brea-Olinda Unified"],
    "Placentia": ["Placentia-Yorba Linda Unified"],
    "Yorba Linda": ["Placentia-Yorba Linda Unified"],
    "La Habra": ["La Habra City Elementary", "Fullerton Joint Union High"],
    "Buena Park": ["Buena Park Elementary", "Fullerton Joint Union High"],
    "Cypress": ["Cypress Elementary", "Anaheim Union High"],
    "Stanton": ["Savanna Elementary", "Anaheim Union High"],
    "La Palma": ["Centralia Elementary", "Anaheim Union High"],
    "Los Alamitos": ["Los Alamitos Unified"],
}

ZHVF_ZIP = "https://files.zillowstatic.com/research/public_csvs/zhvf_growth/Zip_zhvf_growth_uc_sfrcondo_tier_0.33_0.67_sm_sa_month.csv"
ZHVF_METRO = "https://files.zillowstatic.com/research/public_csvs/zhvf_growth/Metro_zhvf_growth_uc_sfrcondo_tier_0.33_0.67_sm_sa_month.csv"
CAASPP = "https://caaspp-elpac.ets.org/caaspp/researchfiles/sb_ca2025_1_csv_v1.zip"
CENSUS_YEAR = 2024


def log(*args):
    print(*args, file=sys.stderr, flush=True)


def curl(url):
    result = subprocess.run(
        ["curl", "--fail", "--silent", "--show-error", "--location", "--retry", "3", "--max-time", "180", url],
        capture_output=True,
    )
    if result.returncode:
        raise RuntimeError(f"download failed for {url}: {result.stderr.decode(errors='replace')}")
    return result.stdout


def num(value):
    try:
        number = float(str(value).strip())
    except (TypeError, ValueError):
        return None
    return number if number == number else None


def load_zhvf():
    cities = json.loads((DATA / "cities.json").read_text())
    wanted = {zip_code for city in cities for zip_code in city.get("zips") or []}
    rows = {}
    reader = csv.DictReader(io.StringIO(curl(ZHVF_ZIP).decode("utf-8")))
    forecast_col = None
    for name in reader.fieldnames or []:
        if name[:4].isdigit() and name > (reader.fieldnames[9] if reader.fieldnames else ""):
            forecast_col = name
    # The one-year column is the latest date header, 12 months after BaseDate.
    date_cols = [name for name in (reader.fieldnames or []) if name[:4].isdigit()]
    forecast_col = date_cols[-1]
    base_date = None
    for row in reader:
        zip_code = row.get("RegionName")
        if zip_code not in wanted:
            continue
        base_date = row.get("BaseDate") or base_date
        value = num(row.get(forecast_col))
        if value is None:
            continue
        rows[zip_code] = {"forecast_percent": value, "base_date": row.get("BaseDate"), "horizon": forecast_col}
    metro = None
    metro_reader = csv.DictReader(io.StringIO(curl(ZHVF_METRO).decode("utf-8")))
    metro_cols = [name for name in (metro_reader.fieldnames or []) if name[:4].isdigit()]
    metro_col = metro_cols[-1]
    for row in metro_reader:
        if row.get("RegionName") == "Los Angeles, CA":
            metro = {
                "name": "Los Angeles-Long Beach-Anaheim, CA",
                "forecast_percent": num(row.get(metro_col)),
                "base_date": row.get("BaseDate"),
                "horizon": metro_col,
            }
            break
    return {"zips": rows, "metro": metro, "forecast_column": forecast_col, "base_date": base_date}


def load_census():
    base = f"https://www2.census.gov/programs-surveys/acs/summary_file/{CENSUS_YEAR}/table-based-SF/data/5YRData/"
    gaz_url = None
    for year in range(datetime.now(TZ).year, 2022, -1):
        url = f"https://www2.census.gov/geo/docs/maps-data/data/gazetteer/{year}_Gazetteer/{year}_gaz_place_06.txt"
        probe = subprocess.run(["curl", "-sSI", "--max-time", "30", "-o", "/dev/null", "-w", "%{http_code}", url], capture_output=True, text=True)
        if probe.stdout.strip() == "200":
            gaz_url = url
            break
    if not gaz_url:
        raise RuntimeError("Census gazetteer unavailable")
    cities = json.loads((DATA / "cities.json").read_text())
    gaz_text = curl(gaz_url).decode("utf-8", errors="replace")
    first = gaz_text.splitlines()[0]
    sep = "|" if "|" in first else "\t"
    places = {}
    for row in csv.DictReader(io.StringIO(gaz_text), delimiter=sep):
        name = (row.get("NAME") or "").strip()
        for city in cities:
            if name in (city["name"] + " city", city["name"] + " CDP"):
                places["1600000US" + row["GEOID"].strip()] = city["name"]
    ids = dict(places)
    for city in cities:
        for zip_code in city.get("zips") or []:
            ids["860Z200US" + zip_code] = "ZIP " + zip_code

    def table(code, field):
        text = curl(base + f"acsdt5y{CENSUS_YEAR}-{code}.dat").decode("utf-8", errors="replace")
        out = {}
        for row in csv.DictReader(io.StringIO(text), delimiter="|"):
            if row.get("GEO_ID") in ids:
                value = num(row.get(field))
                out[ids[row["GEO_ID"]]] = value if value is not None and value >= 0 else None
        return out

    income = table("b19013", "B19013_E001")
    rent = table("b25064", "B25064_E001")
    areas = {}
    for name in set(income) | set(rent):
        areas[name] = {"median_household_income": income.get(name), "median_gross_rent": rent.get(name)}
    return {"period": f"{CENSUS_YEAR - 4}–{CENSUS_YEAR}", "year": CENSUS_YEAR, "areas": areas, "income_url": base + f"acsdt5y{CENSUS_YEAR}-b19013.dat", "rent_url": base + f"acsdt5y{CENSUS_YEAR}-b25064.dat"}


def load_schools():
    archive = zipfile.ZipFile(io.BytesIO(curl(CAASPP)))
    raw = archive.read("sb_ca2025_1_csv_v1.txt").decode("latin-1")
    districts = {}
    for row in csv.DictReader(io.StringIO(raw), delimiter="^"):
        if row.get("County Code") != "30" or row.get("Type ID") != "6":
            continue
        if row.get("School Code") not in ("0000000", "0") or row.get("Student Group ID") != "1" or row.get("Grade") != "13":
            continue
        name = row.get("District Name")
        item = districts.setdefault(name, {"ela": None, "math": None, "tested": 0, "year": "2024-25"})
        pct = num(row.get("Percentage Standard Met and Above"))
        tested = num(row.get("Total Students Tested with Scores")) or 0
        if row.get("Test ID") == "1":
            item["ela"] = pct
            item["tested"] += tested
        elif row.get("Test ID") == "2":
            item["math"] = pct
            item["tested"] += tested
    cities = {}
    for city, names in CITY_DISTRICTS.items():
        parts = []
        for name in names:
            item = districts.get(name)
            if not item or item["ela"] is None or item["math"] is None:
                continue
            parts.append({"district": name, "ela": item["ela"], "math": item["math"], "tested": item["tested"]})
        if not parts:
            continue
        weight = sum(part["tested"] for part in parts) or len(parts)
        ela = sum(part["ela"] * (part["tested"] or 1) for part in parts) / weight
        math = sum(part["math"] * (part["tested"] or 1) for part in parts) / weight
        cities[city] = {
            "districts": [part["district"] for part in parts],
            "ela_met_and_above": round(ela, 2),
            "math_met_and_above": round(math, 2),
            "score": round((ela + math) / 2, 2),
            "year": "2024-25",
        }
    return {"source": CAASPP, "year": "2024-25", "cities": cities}


def main():
    previous = json.loads(OUT.read_text()) if OUT.exists() else None
    try:
        payload = {
            "generated_at": datetime.now(TZ).isoformat(timespec="seconds"),
            "zhvf": load_zhvf(),
            "census": load_census(),
            "schools": load_schools(),
        }
    except Exception as error:
        if previous:
            log(f"Community inputs refresh failed, keeping previous file: {error}")
            return
        raise
    OUT.write_text(json.dumps(payload, separators=(",", ":")))
    log(f"Wrote {OUT} with {len(payload['zhvf']['zips'])} ZIP forecasts and {len(payload['schools']['cities'])} city school scores.")


if __name__ == "__main__":
    main()
