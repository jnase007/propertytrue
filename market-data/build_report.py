#!/usr/bin/env python3
"""Build PropertyTrue monthly Orange County market reports from Zillow, FHFA, and Census data.

Usage:
  python3 build_report.py                         # all cities in cities.json
  python3 build_report.py --cities costamesa irvine newportbeach
  python3 build_report.py --offline               # rebuild from last filtered extracts
"""
import argparse, concurrent.futures as cf, csv, hashlib, io, json, math, re
import subprocess, sys, tempfile, time
from datetime import datetime, date, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache" / "extracts"
ZIL = "https://files.zillowstatic.com/research/public_csvs/"
TZ = ZoneInfo("America/Los_Angeles")

def log(*a):
    print(*a, file=sys.stderr, flush=True)

def curl(url, extra=()):
    cmd = ["curl", "--fail", "--silent", "--show-error", "--location",
           "--retry", "4", "--retry-delay", "2", "--connect-timeout", "20",
           "--max-time", "240", *extra, url]
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode:
        raise RuntimeError(f"curl failed ({p.returncode}) for {url}: {p.stderr.decode(errors='replace')}")
    return p.stdout

def head(url):
    raw = curl(url, ["--head"]).decode("iso-8859-1")
    blocks = [b for b in re.split(r"\r?\n\r?\n", raw) if b.startswith("HTTP/")]
    h = {}
    for line in blocks[-1].splitlines()[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            h[k.lower()] = v.strip()
    return h

def month_shift(m, n):
    y, mo = map(int, m[:7].split("-"))
    v = y * 12 + mo - 1 + n
    return f"{v // 12:04d}-{v % 12 + 1:02d}"

def num(v):
    if v is None:
        return None
    v = str(v).strip()
    if v.upper() in ("", "NA", "N/A", "NULL", "NAN", "NONE"):
        return None
    try:
        x = float(v)
    except ValueError:
        return None
    if not math.isfinite(x):
        return None
    return int(x) if x.is_integer() else x

def atomic(path, text):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    tmp.replace(path)

def pacific(http_date):
    if not http_date:
        return None
    return parsedate_to_datetime(http_date).astimezone(TZ).isoformat()

def cached(key, url, selector, loader, offline=False, refresh=False):
    CACHE.mkdir(parents=True, exist_ok=True)
    sig = hashlib.sha256(json.dumps([url, selector], sort_keys=True).encode()).hexdigest()[:12]
    path = CACHE / f"{key}.json"
    old = json.loads(path.read_text()) if path.exists() else None
    if offline:
        if old is None:
            raise RuntimeError(f"No cached extract for {key}")
        if old.get("signature") != sig:
            raise RuntimeError(f"Cached extract for {key} does not cover the selected areas; rerun without --offline")
        return old
    h = head(url)
    version = h.get("etag") or h.get("last-modified")
    if old and not refresh and version and old.get("version") == version and old.get("signature") == sig:
        log(f"{key}: unchanged, using filtered cache")
        return old
    t = time.time()
    data = loader(h)
    after = head(url)
    if version and (after.get("etag") or after.get("last-modified")) != version:
        raise RuntimeError(f"{key} changed during download; rerun to get a consistent file")
    result = {
        "signature": sig, "version": version,
        "source": {
            "url": url, "file_last_modified": pacific(h.get("last-modified")),
            "file_bytes": int(h.get("content-length", 0)),
            "retrieved_at": datetime.now(TZ).isoformat(timespec="seconds"),
        },
        **data,
    }
    atomic(path, json.dumps(result, separators=(",", ":")))
    log(f"{key}: extracted in {time.time()-t:.1f}s")
    return result


ZIL = "https://files.zillowstatic.com/research/public_csvs/"

# metric: (label, unit, directory, filename suffix, geography levels)
METRICS = {
 "zhvi": ("Typical home value (ZHVI)","money","zhvi","zhvi_uc_sfrcondo_tier_0.33_0.67_sm_sa_month",["City","County","State","Neighborhood","Zip"]),
 "zori": ("Typical monthly rent (ZORI)","rent","zori","zori_uc_sfrcondomfr_sm_month",["City","County","Zip"]),
 "mlp": ("Median list price","money","mlp","mlp_uc_sfrcondo_sm_month",["City","County","State","Neighborhood","Zip"]),
 "inventory": ("For-sale inventory","count","invt_fs","invt_fs_uc_sfrcondo_sm_month",["City","County","State","Neighborhood","Zip"]),
 "new_listings": ("New listings","count","new_listings","new_listings_uc_sfrcondo_sm_month",["City","County","State","Zip"]),
 "pending": ("Newly pending listings","count","new_pending","new_pending_uc_sfrcondo_sm_month",["City","County","State","Zip"]),
 "days_pending": ("Average days to pending","days","mean_doz_pending","mean_doz_pending_uc_sfrcondo_sm_month",["City","County","State","Zip"]),
 "price_cuts": ("Share of listings with a price cut","pct","perc_listings_price_cut","perc_listings_price_cut_uc_sfrcondo_sm_month",["City","County","State","Zip"]),
 "sale_price": ("Median sale price","money","median_sale_price","median_sale_price_uc_sfrcondo_month",["City","County","State","Zip"]),
 "sale_to_list": ("Median sale-to-list ratio","pct","median_sale_to_list","median_sale_to_list_uc_sfrcondo_month",["City","County","State","Zip"]),
 "sfr": ("Single-family typical home value (ZHVI)","money","zhvi","zhvi_uc_sfr_tier_0.33_0.67_sm_sa_month",["City","Zip","Neighborhood"]),
 "condo": ("Condo typical home value (ZHVI)","money","zhvi","zhvi_uc_condo_tier_0.33_0.67_sm_sa_month",["City","Zip","Neighborhood"]),
}

RIGHTS = {
 "zillow": {
   "name":"Zillow Research",
   "url":"https://www.zillow.com/corp/Terms.htm",
   "status":"allowed_with_attribution",
   "note":"Zillow describes its downloadable research data as free for public use, consistent with its Terms of Use. The use-of-content terms permit real estate market analysis using aggregate data and display of derivative works, provided every page includes “Data Provided by Zillow Group,” without Zillow logos or any implied relationship.",
 },
 "fhfa": {
   "name":"FHFA",
   "url":"https://www.fhfa.gov/faqs/hpi",
   "status":"allowed_with_attribution",
   "note":"FHFA says its House Price Index data are freely available for use and asks users to cite “Source: FHFA HPI®” or a similar attribution.",
 },
 "census": {
   "name":"U.S. Census Bureau",
   "url":"https://www.census.gov/about/policies/open-gov/open-data.html",
   "status":"allowed_with_attribution",
   "note":"The U.S. Census Bureau publishes its data as open data for public use, including commercial activity. Credit the U.S. Census Bureau.",
 },
}

def stream_csv(url, save):
    with tempfile.TemporaryFile() as err:
        p=subprocess.Popen(["curl","--fail","--silent","--show-error","--location","--compressed","--retry","4",
                            "--connect-timeout","20","--max-time","300",url],stdout=subprocess.PIPE,stderr=err)
        try:
            with io.TextIOWrapper(p.stdout,encoding="utf-8-sig",newline="") as f:
                result=save(f)
        except BaseException:
            p.terminate()
            p.wait()
            raise
        rc=p.wait()
        if rc:
            err.seek(0)
            raise RuntimeError(f"Failed to download {url}: {err.read().decode(errors='replace')}")
        return result

def load_zillow(metric,geo,offline=False,refresh=False):
    label,unit,directory,suffix,_=METRICS[metric]
    url=ZIL+f"{directory}/{geo}_{suffix}.csv"
    def load(h):
        def save(f):
            reader=csv.reader(f)
            header=next(reader)
            dates=[i for i,c in enumerate(header) if re.fullmatch(r"\d{4}-\d{2}-\d{2}",c)]
            meta=[i for i in range(len(header)) if i not in dates]
            rows=[]
            for row in reader:
                r={header[i]:row[i] for i in meta}
                keep=((r.get("State")=="CA" and r.get("CountyName")=="Orange County")
                      or (geo=="County" and r.get("State")=="CA" and r.get("RegionName")=="Orange County")
                      or (geo=="State" and r.get("RegionName")=="California"))
                if keep:
                    series={}
                    for i in dates[-25:]:
                        x=num(row[i])
                        if x is not None and metric in ("price_cuts","sale_to_list"):
                            x=round(x*100,4)
                        series[header[i][:7]]={"date":header[i],"value":x}
                    r["series"]=series
                    rows.append(r)
            # Detect change in source units instead of silently multiplying by 100.
            if metric in ("price_cuts","sale_to_list"):
                vals=[v["value"] for r in rows for v in r["series"].values() if v["value"] is not None]
                if vals and max(vals)>300:
                    raise RuntimeError(f"Unexpected units in {url}")
            return {"rows":rows}
        return stream_csv(url,save)
    return cached("v2_"+metric+"_"+geo,url,{"area":"Orange County CA","v":2},load,offline,refresh)

def load_fhfa(offline=False,refresh=False):
    url="https://www.fhfa.gov/hpi/download/monthly/hpi_master.csv"
    def load(h):
        def save(f):
            out={"Orange County metro division":{},"California":{}}
            for r in csv.DictReader(f):
                if r["hpi_type"]!="traditional" or r["hpi_flavor"]!="purchase-only" or r["frequency"]!="quarterly":
                    continue
                name=None
                if r["level"]=="MSA" and r["place_id"]=="11244":name="Orange County metro division"
                if r["level"]=="State" and r["place_id"]=="CA":name="California"
                if name and num(r["index_nsa"]) is not None:
                    out[name][f'{r["yr"]}Q{r["period"]}']=num(r["index_nsa"])
            return {"regions":{k:dict(sorted(v.items())[-8:]) for k,v in out.items()}}
        return stream_csv(url,save)
    return cached("v2_fhfa",url,{"v":1},load,offline,refresh)

def cities_config():
    return sorted(json.loads((ROOT/"cities.json").read_text()),key=lambda c:(c["name"]!="Costa Mesa",c["name"]))


def load_census(offline=False,refresh=False):
    # Census table-based summary files don't require an API key.
    CACHE.mkdir(parents=True,exist_ok=True)
    statepath=CACHE/"v2_census_year.txt"
    if offline:
        if not statepath.exists():raise RuntimeError("No cached Census data")
        year=int(statepath.read_text())
    else:
        year=None
        for y in range(datetime.now(TZ).year,2023,-1):
            u=f"https://www2.census.gov/programs-surveys/acs/summary_file/{y}/table-based-SF/data/5YRData/acsdt5y{y}-b25077.dat"
            p=subprocess.run(["curl","-sSI","--max-time","30","-o","/dev/null","-w","%{http_code}",u],capture_output=True,text=True)
            if p.stdout.strip()=="200":
                year=y
                break
        if year is None:raise RuntimeError("Could not find a Census ACS five-year release")
        oldyear=statepath.read_text().strip() if statepath.exists() else ""
    base=f"https://www2.census.gov/programs-surveys/acs/summary_file/{year}/table-based-SF/data/5YRData/"
    cities=cities_config()

    gazurl=None
    gazstate=CACHE/"v2_census_gaz.txt"
    if offline:
        gazurl=gazstate.read_text().strip()
    else:
        for y in range(datetime.now(TZ).year,2023,-1):
            u=f"https://www2.census.gov/geo/docs/maps-data/data/gazetteer/{y}_Gazetteer/{y}_gaz_place_06.txt"
            p=subprocess.run(["curl","-sSI","--max-time","30","-o","/dev/null","-w","%{http_code}",u],capture_output=True,text=True)
            if p.stdout.strip()=="200":
                gazurl=u
                break
        if not gazurl:raise RuntimeError("Could not find Census California place codes")

    def gazload(h):
        def save(f):
            first=f.readline()
            sep="|" if "|" in first else "\t"
            firstcols=[x.strip() for x in first.rstrip("\r\n").split(sep)]
            out={}
            wanted={c["name"] for c in cities}
            for row in csv.DictReader(f,fieldnames=firstcols,delimiter=sep):
                n=row["NAME"].strip()
                for c in wanted:
                    if n in (c+" city",c+" CDP"):
                        out[c]="1600000US"+row["GEOID"].strip()
            return {"places":out}
        return gazloadcache(h,save)
    def gazloadcache(h,save):
        return stream_csv(gazurl,save)

    gaz=cached("v2_census_gaz",gazurl,{"cities":[c["name"] for c in cities],"v":1},gazload,offline,refresh)
    ids={v:k for k,v in gaz["places"].items()}
    ids.update({"0500000US06059":"Orange County","0400000US06":"California"})
    for c in cities:
        for z in c["zips"]:
            ids["860Z200US"+z]="ZIP "+z

    tables={}
    for code,metric in [("b25077","owner_estimated_median_value"),("b25064","median_gross_rent")]:
        url=base+f"acsdt5y{year}-{code}.dat"
        def load(h,url=url,code=code):
            def save(f):
                out={}
                for r in csv.DictReader(f,delimiter="|"):
                    if r["GEO_ID"] in ids:
                        vals={}
                        for k,v in r.items():
                            if k and "_E" in k:
                                x=num(v)
                                vals[k]=x if x is not None and x>=0 else None
                        out[ids[r["GEO_ID"]]]=vals
                return {"year":year,"areas":out}
            return stream_csv(url,save)
        tables[metric]=cached("v2_census_"+code,url,{"ids":sorted(ids),"v":1},load,offline,refresh)
    if not offline:
        statepath.write_text(str(year))
        gazstate.write_text(gazurl)
    areas={}
    for name in ids.values():
        own=tables["owner_estimated_median_value"]["areas"].get(name,{})
        rent=tables["median_gross_rent"]["areas"].get(name,{})
        ten={}
        total=ten.get("B25003_E001")
        owner=ten.get("B25003_E002")
        areas[name]={
            "owner_estimated_median_value":own.get("B25077_E001"),
            "median_gross_rent":rent.get("B25064_E001"),
            "occupied_homes":total,
            "owner_occupied_percent":round(owner/total*100,2) if owner is not None and total else None,
        }
    sources={
        "census_value":tables["owner_estimated_median_value"]["source"],
        "census_rent":tables["median_gross_rent"]["source"],
    }
    return {"period":f"{year-4}–{year}","areas":areas,"sources":sources}

def download_all(offline=False,refresh=False):
    jobs={}
    for m,spec in METRICS.items():
        for g in spec[4]:
            jobs[m+"_"+g]=(m,g)
    data={}
    with cf.ThreadPoolExecutor(max_workers=6) as ex:
        fs={ex.submit(load_zillow,m,g,offline,refresh):k for k,(m,g) in jobs.items()}
        fs[ex.submit(load_fhfa,offline,refresh)]="fhfa"
        fs[ex.submit(load_census,offline,refresh)]="census"
        errors=[]
        for f in cf.as_completed(fs):
            k=fs[f]
            try:data[k]=f.result()
            except Exception as e:
                errors.append(f"{k}: {e}")
        if errors:raise RuntimeError("Download failed:\n"+"\n".join(errors))
    return data

def norm(s):
    return re.sub("[^a-z0-9]","",s.lower())

def slugify(s):
    return re.sub("[^a-z0-9]+","-",s.lower()).strip("-")

def pct_change(a,b):
    return round((a/b-1)*100,3) if a is not None and b not in (None,0) else None

class Index:
    def __init__(self,D):
        self.rows={}
        for k,v in D.items():
            if "rows" not in v:continue
            m,g=k.rsplit("_",1)
            self.rows[(m,g)]=v["rows"]
    def find(self,m,g,name,city=None):
        hits=[r for r in self.rows.get((m,g),[]) if r.get("RegionName")==name and (city is None or r.get("City")==city)]
        if len(hits)>1:raise RuntimeError(f"Ambiguous Zillow region: {m} {g} {name} {city}")
        return hits[0] if hits else None

def point(r,m,month):
    empty={"value":None,"as_of":None,"previous_year":None,"yoy_percent":None,"yoy_difference":None,"history":[]}
    if not r:return empty
    s=r["series"]
    avail=[k for k,v in s.items() if v["value"] is not None and k<=month]
    if not avail:return empty
    k=max(avail)
    cur=s[k]
    prev=s.get(month_shift(k,-12),{}).get("value")
    return {
      "value":cur["value"],"as_of":cur["date"],"previous_year":prev,
      "yoy_percent":pct_change(cur["value"],prev),
      "yoy_difference":round(cur["value"]-prev,3) if prev is not None else None,
      "history":[dict(month=h,**s.get(h,{"date":None,"value":None})) for h in [month_shift(month,-i) for i in reversed(range(12))]],
    }

ALIASES={
 ("Irvine","greatpark"):"Orange County Great Park",
 ("Santa Ana","downtownsantaana"):"Downtown",
}

def match_neighborhood(c,neighborhood_name,sub):
    n=norm(neighborhood_name)
    sn=norm(sub["name"])
    if n==sn:return True
    alias=ALIASES.get((c["name"],sn))
    if alias and n==norm(alias):return True
    if n==norm(sub["name"]+" "+c["name"]):return True
    return False

def display_sub(c,s):
    fixes={"Top Of The World":"Top of the World","Corona Del Mar":"Corona del Mar",
           "Rancho De Los Alisos":"Rancho de los Alisos"}
    if c["name"]=="Costa Mesa" and s["path"].count("/")>2:
        return "Mesa Verde "+s["name"]
    return fixes.get(s["name"],s["name"])

def assemble(c,D,I,month):
    name=c["name"]
    gaps=[]
    def local(m):
        if name=="Corona del Mar":
            if METRICS[m][4].count("Neighborhood"):
                r=I.find(m,"Neighborhood","Corona del Mar","Newport Beach")
                if r and point(r,m,month)["value"] is not None:
                    return point(r,m,month)|{"basis":"Corona del Mar neighborhood"}
            if "Zip" in METRICS[m][4]:
                r=I.find(m,"Zip","92625")
                return point(r,m,month)|{"basis":"ZIP code 92625"}
        r=I.find(m,"City",name)
        return point(r,m,month)|{"basis":name}

    cur={m:local(m) for m in METRICS}
    county={m:point(I.find(m,"County","Orange County"),m,month) for m in METRICS}
    state={m:point(I.find(m,"State","California"),m,month) for m in METRICS}
    for m,p in cur.items():
        if p["value"] is None:
            gaps.append(f"{METRICS[m][0]}: unavailable.")
        elif p["as_of"][:7]!=month:
            gaps.append(f"{METRICS[m][0]}: latest available data is {p['as_of']}.")
        if name=="Corona del Mar" and p["value"] is not None and p["basis"]=="ZIP code 92625":
            gaps.append(f"{METRICS[m][0]}: uses ZIP code 92625 because no Corona del Mar neighborhood series is available.")

    neighborhoods=[]
    seen=set()
    for r in I.rows.get(("zhvi","Neighborhood"),[]):
        if r.get("City")==name or (name=="Corona del Mar" and r.get("City")=="Newport Beach" and r["RegionName"]=="Corona del Mar"):
            seen.add(r["RegionName"])
    for n in sorted(seen):
        cityparent="Newport Beach" if name=="Corona del Mar" else name
        vals={m:point(I.find(m,"Neighborhood",n,cityparent),m,month) for m in METRICS if "Neighborhood" in METRICS[m][4]}
        subs=[s for s in c["submarkets"] if match_neighborhood(c,n,s)]
        url="https://propertytrue.com"+subs[0]["path"] if subs else None
        if name=="Newport Beach" and n=="Corona del Mar":url="https://propertytrue.com/coronadelmar"
        if name=="Corona del Mar":url="https://propertytrue.com/coronadelmar"
        neighborhoods.append({"name":n,"url":url,"metrics":vals})
    neighborhoods.sort(key=lambda n:-(n["metrics"]["zhvi"]["value"] or 0))

    zipset=set(c["zips"])
    for m in ("zhvi","zori"):
        for r in I.rows.get((m,"Zip"),[]):
            if r.get("City")==name:zipset.add(r["RegionName"])
    zips=[]
    census=D["census"]
    for z in sorted(zipset):
        vals={m:point(I.find(m,"Zip",z),m,month) for m in METRICS if "Zip" in METRICS[m][4]}
        zips.append({"zip":z,"metrics":vals,"census":census["areas"].get("ZIP "+z,{})})
        if vals["zhvi"]["value"] is None:gaps.append(f"ZIP code {z}: Zillow home value unavailable.")

    if not neighborhoods:gaps.append("No Zillow neighborhood series; city ZIP-code data is provided instead.")
    trend=[]
    for i in reversed(range(12)):
        mo=month_shift(month,-i)
        row={"month":mo}
        for m in METRICS:
            h=next((x for x in cur[m]["history"] if x["month"]==mo),{})
            row[m]=h.get("value")
        trend.append(row)

    today=datetime.now(TZ).date()
    nm=month_shift(month,2)
    nxt=date(int(nm[:4]),int(nm[5:]),20)
    while nxt<=today:
        nm=month_shift(nm,1)
        nxt=date(int(nm[:4]),int(nm[5:]),20)

    fhfa=[]
    for region,s in D["fhfa"]["regions"].items():
        if not s:continue
        q=max(s)
        prev=str(int(q[:4])-1)+q[4:]
        fhfa.append({"region":region,"quarter":q,"index":s[q],"yoy_percent":pct_change(s[q],s.get(prev))})

    sources={}
    for k,v in D.items():
        if "source" in v:sources[k]=v["source"]
    sources.update(census["sources"])

    charts=[
      {"id":"price-trend","title":f"{name} home values and prices","type":"line",
       "x":{"field":"month","label":"Month"},"y":{"label":"US dollars","format":"currency"},
       "series":[{"field":"zhvi","label":"Typical home value (Zillow ZHVI)","unit":"USD"},
                 {"field":"mlp","label":"Median list price (Zillow)","unit":"USD"},
                 {"field":"sale_price","label":"Median sale price (Zillow)","unit":"USD"}],
       "data":[{k:r[k] for k in ("month","zhvi","mlp","sale_price")} for r in trend],
       "attribution":"Data Provided by Zillow Group."},
      {"id":"listing-trend","title":f"{name} for-sale inventory and new listings","type":"bar",
       "x":{"field":"month","label":"Month"},"y":{"label":"Number of listings"},
       "series":[{"field":"inventory","label":"For-sale inventory (Zillow)","unit":"listings"},
                 {"field":"new_listings","label":"New listings (Zillow)","unit":"listings"}],
       "data":[{k:r[k] for k in ("month","inventory","new_listings")} for r in trend],
       "attribution":"Data Provided by Zillow Group."},
    ]
    area_census=census["areas"].get(name,{})
    if not area_census and name=="Corona del Mar":
        area_census={}
    if not area_census:
        gaps.append("No separate Census ACS estimate for this market; ZIP-code estimates may still be available.")
    return {
      "schema_version":2,"generated_at":datetime.now(TZ).isoformat(timespec="seconds"),
      "city":name,"state":"CA","site":c,"report_month":month,"next_update":nxt.isoformat(),
      "units":{m:{"label":s[0],"unit":s[1]} for m,s in METRICS.items()},
      "current":cur,"trend":trend,"charts":charts,
      "comparisons":[{"name":name,"metrics":cur},{"name":"Orange County","metrics":county},{"name":"California","metrics":state}],
      "neighborhoods":neighborhoods,"zips":zips,
      "census":{"period":census["period"],"area":area_census,
                "Orange County":census["areas"].get("Orange County",{}),
                "California":census["areas"].get("California",{})},
      "fhfa":fhfa,"sources":sources,"usage_terms":RIGHTS,"gaps":gaps,
    }

def validate(text):
    for pattern,label in [(r"redfin","excluded source"),(r"realtor","forbidden wording"),(r"crmls","excluded listing source")]:
        if re.search(pattern,text,re.I):
            raise RuntimeError(f"Generated output contains {label}: {pattern}")

def main():
    ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cities",nargs="+",help="City names or slugs; default: every city in cities.json")
    ap.add_argument("--offline",action="store_true",help="Use previously downloaded filtered data")
    ap.add_argument("--refresh",action="store_true",help="Force fresh downloads")
    ap.add_argument("--output",type=Path,default=ROOT)
    args=ap.parse_args()
    cities=cities_config()
    if args.cities:
        lookup={norm(k):c for c in cities for k in (c["name"],c["slug"])}
        chosen=[]
        for q in args.cities:
            if norm(q) not in lookup:ap.error(f"Unknown city: {q}")
            if lookup[norm(q)] not in chosen:chosen.append(lookup[norm(q)])
        cities=chosen
    D=download_all(args.offline,args.refresh)
    # Use the latest month for which both statewide and Orange County home values exist.
    I=Index(D)
    county=I.find("zhvi","County","Orange County")
    state=I.find("zhvi","State","California")
    def available(r):return {k for k,v in r["series"].items() if v["value"] is not None}
    common=available(county)&available(state)
    if not common:raise RuntimeError("No common Zillow home-value month")
    month=max(common)

    from render_report import render,render_submarket
    checks=[]
    neighborhood_index=[]
    for c in cities:
        d=assemble(c,D,I,month)
        stem=slugify(c["name"])
        subs=[]
        seen=set()
        for s in c["submarkets"]:
            # College Park and Mesa del Mar share a page; write one section for that page.
            pagekey=s["path"]
            if pagekey in seen:continue
            seen.add(pagekey)
            spec=dict(s)
            if c["name"]=="Costa Mesa" and s["name"] in ("College Park","Mesa del Mar"):
                spec["name"]="College Park and Mesa del Mar"
            text,sub=render_submarket(d,spec)
            if text is None:
                neighborhood_index.append({"city":c["name"],"name":s["name"],"url":"https://propertytrue.com"+pagekey,"status":"no data"})
                continue
            subdir=args.output/"submarkets"/stem
            subslug=slugify(spec["name"])
            validate(text)
            j=json.dumps(sub|{"report_month":month,"city":c["name"],"usage_terms":{"zillow":RIGHTS["zillow"]}},indent=2,ensure_ascii=False)+"\n"
            validate(j)
            atomic(subdir/(subslug+".md"),text)
            atomic(subdir/(subslug+".json"),j)
            subs.append({"name":spec["name"],"url":sub["url"],"basis":sub["basis"],
                         "markdown":str((subdir/(subslug+".md")).relative_to(args.output))})
        d["submarkets"]=subs
        neighborhood_index.extend([{"city":c["name"],"status":"built",**s} for s in subs])
        md=render(d);js=json.dumps(d,indent=2,ensure_ascii=False)+"\n"
        validate(md);validate(js)
        atomic(args.output/(stem+"-data.json"),js)
        atomic(args.output/(stem+"-report.md"),md)
        checks.append({"city":c["name"],"report_month":month,
          "typical_home_value":d["current"]["zhvi"]["value"],
          "median_list_price":d["current"]["mlp"]["value"],
          "median_sale_price":d["current"]["sale_price"]["value"],
          "typical_rent":d["current"]["zori"]["value"],
          "neighborhoods_with_data":len(d["neighborhoods"]),"zip_codes":len(d["zips"]),
          "submarket_sections":len(subs),"gaps":d["gaps"]})
    if not args.cities:
        atomic(args.output/"data-check.json",json.dumps(checks,indent=2,ensure_ascii=False)+"\n")
        atomic(args.output/"submarkets"/"index.json",json.dumps(neighborhood_index,indent=2,ensure_ascii=False)+"\n")
    else:
        atomic(args.output/"data-check-selected.json",json.dumps(checks,indent=2,ensure_ascii=False)+"\n")
    log(f"Wrote {len(checks)} city reports and {sum(len(x['submarkets']) for x in [])+sum(c['submarket_sections'] for c in checks)} neighborhood sections to {args.output}")

if __name__=="__main__":
    main()
