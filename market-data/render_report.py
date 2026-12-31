
import json
from datetime import datetime
from build_report import METRICS, match_neighborhood, display_sub

def month(s):
 return datetime.strptime(s[:7],"%Y-%m").strftime("%B %Y") if s else "Unavailable"

def day(s):
 if not s:return "Unavailable"
 d=datetime.fromisoformat(s)
 return f"{d.strftime('%B')} {d.day}, {d.year}"

def fmt(x,kind="money"):
 if x is None:return "Unavailable"
 if kind=="money":return "$"+f"{x:,.0f}"
 if kind=="count":return f"{x:,.0f}"
 if kind=="pct":return f"{x:.1f}%"
 if kind=="days":return f"{x:,.1f}".rstrip("0").rstrip(".")+" days"
 if kind=="rent":return "$"+f"{x:,.0f} per month"
 raise ValueError(kind)

def F(p,m):
 return fmt((p or {}).get("value"),METRICS[m][1])

def Y(p,m):
 if not p or p.get("value") is None:return "Unavailable"
 if METRICS[m][1] in ("pct","days"):
  x=p.get("yoy_difference")
  unit=" percentage points" if METRICS[m][1]=="pct" else " days"
 else:
  x=p.get("yoy_percent");unit="%"
 if x is None:return "YoY change unavailable"
 if abs(x)<.05:return "Unchanged from a year earlier"
 return ("+" if x>0 else "−")+f"{abs(x):.1f}"+unit

def moved(p,m="zhvi"):
 if not p or p.get("value") is None or p.get("yoy_percent") is None:
  return "with no year-over-year change available"
 x=p["yoy_percent"]
 if abs(x)<.05:return "unchanged from a year earlier"
 return f"{'up' if x>0 else 'down'} {abs(x):.1f}% from a year earlier"

def table(headers,rows):
 units = ('For-sale inventory','New listings','Newly pending listings')
 headers = [h + ' (number of listings)' if h in units else h for h in headers]
 rows = [[str(c) + ' listings' if i == 0 and c in units else c for i,c in enumerate(r)] for r in rows]
 rows = [[(c.replace('For-sale inventory listings','For-sale inventory (number of listings)').replace('New listings listings','New listings (number of listings)').replace('Newly pending listings listings','Newly pending listings (number of listings)') if i == 0 and isinstance(c,str) else c) for i,c in enumerate(r)] for r in rows]

 return "\n".join(["| "+" | ".join(headers)+" |","| "+" | ".join("---" for _ in headers)+" |"]+
  ["| "+" | ".join(str(c).replace("|","/") for c in row)+" |" for row in rows])

def link(n,u):
 return ('[' + n + '](' + u + ')') if u else n

def dated(p,m):
 if not p or p.get("value") is None:return "Unavailable"
 return f"{F(p,m)} ({month(p['as_of'])})"

def harmony(*ps):
 return sorted({day(p["as_of"]) for p in ps if p and p.get("as_of")})

def faq_schema(faq):
 schema={"@context":"https://schema.org","@type":"FAQPage",
 "mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]}
 return "~~~html\n"+'<script type="application/ld+json">\n'+json.dumps(schema,indent=2,ensure_ascii=False)+"\n"+'</'+'script>\n~~~\n'

ZLABELS={"City":"cities","County":"Orange County","State":"California","Neighborhood":"neighborhoods","Zip":"ZIP codes"}

def sources_text(d,keys=None):
 lines=[]
 for k,s in d["sources"].items():
  if keys is not None and k not in keys:continue
  if k=="fhfa":label="FHFA House Price Index, purchase-only, quarterly, not seasonally adjusted"
  elif k=="census_value":label=f"U.S. Census Bureau, ACS {d['census']['period']}, median value of owner-occupied homes"
  elif k=="census_rent":label=f"U.S. Census Bureau, ACS {d['census']['period']}, median gross rent"
  elif k=="census_tenure":label="U.S. Census Bureau, ACS housing tenure"
  else:
   m,g=k.rsplit("_",1)
   label=f"Zillow Research, {METRICS[m][0]}, {ZLABELS[g]}"
  lines.append(f"- [{label}]({s['url']}), file updated {day(s.get('file_last_modified'))}.")
 return "\n".join(lines)

def terms_text(d,only_zillow=False):
 a=("**Usage terms:** Data Provided by Zillow Group. Zillow makes its [downloadable research data](https://www.zillow.com/research/data/) "
    "available for public use under its [Terms of Use](https://www.zillow.com/corp/Terms.htm), which allow aggregate data to be displayed with attribution. "
    "Zillow does not endorse this report.")
 if only_zillow:return a
 return a+(" Source: FHFA HPI®. [FHFA](https://www.fhfa.gov/faqs/hpi) makes its index freely available and requests attribution. "
 "The U.S. Census Bureau [publishes its data as open data](https://www.census.gov/about/policies/open-gov/open-data.html).")

def market(d):
 c=d["city"];v=d["current"];m=month(d["report_month"])
 inv=v["inventory"];cuts=v["price_cuts"]
 parts=[]
 if inv["value"] is not None and (inv["yoy_percent"] or 0)>0 and cuts["value"] is not None and (cuts["yoy_difference"] or 0)>0:
  parts.append(f"{c} shows mixed conditions, with more signs that buyers have negotiating room than a year earlier.")
 elif inv["value"] is not None and (inv["yoy_percent"] or 0)<0 and cuts["value"] is not None and (cuts["yoy_difference"] or 0)<0:
  parts.append(f"{c} shows signs of tighter supply for buyers than a year earlier.")
 else:
  parts.append(f"The figures for {c} don't point clearly to a buyer's or a seller's market.")
 if inv["value"] is not None:
  parts.append(f"For-sale inventory was {F(inv,'inventory')} listings in {month(inv['as_of'])}, {moved(inv)}.")
 if cuts["value"] is not None:
  parts.append(f"{F(cuts,'price_cuts')} of listings had a price cut in {month(cuts['as_of'])}.")
 return " ".join(parts)

def render(d):
 c=d["city"];v=d["current"];m=month(d["report_month"]);site=d["site"]
 L=[]
 def para(t=""):L.extend([t,""])
 def sec(t):para("## "+t)
 def when(k):return month(v[k]["as_of"]) if v[k]["as_of"] else m

 para(f"**SEO title:** {c} Housing Market Report — {m}: Home Values & Prices | PropertyTrue\n"
      f"**Meta description:** See {c} home values and housing market data for {m}. The typical home value was {F(v['zhvi'],'zhvi')}.\n"
      f"**Canonical URL:** {site['url']}")
 para(f"# {c} Housing Market Report — {m}")
 para(f"**Updated monthly.** Report month: {m}. **Next update:** {day(d['next_update'])}.")
 summary=[]
 if v["zhvi"]["value"] is not None:
  summary.append(f"The typical home value in {c} was **{F(v['zhvi'],'zhvi')}** as of {day(v['zhvi']['as_of'])}, {moved(v['zhvi'])}, according to Zillow.")
 if v["mlp"]["value"] is not None:
  summary.append(f"The median list price was **{F(v['mlp'],'mlp')}** in {when('mlp')}, {moved(v['mlp'])}.")
 extras=[]
 if v["inventory"]["value"] is not None:
  extras.append(f"for-sale inventory was {F(v['inventory'],'inventory')} listings ({moved(v['inventory'])})")
 if v["zori"]["value"] is not None:
  extras.append(f"typical rent was {F(v['zori'],'zori')}")
 if extras:
  summary.append(f"For {m}, "+" and ".join(extras)+".") if all(v[k]["as_of"] and v[k]["as_of"][:7]==d["report_month"] for k in ("inventory","zori") if v[k]["value"] is not None) else summary.append("The latest figures also show that "+" and ".join(extras)+".")
 para(" ".join(summary))
 para(f"I invest in Costa Mesa real estate and look at the market as a family man too. Here's how I'd read these numbers if my own family were buying or selling in {c}.")
 if c=="Corona del Mar":
  basis=[]
  for k in METRICS:
   if v[k]["value"] is not None and v[k].get("basis")=="ZIP code 92625":
    basis.append(METRICS[k][0])
  para("**Geographic note:** Corona del Mar figures use Zillow's Corona del Mar neighborhood series where available."+
       (" ZIP code 92625 is used for: "+", ".join(basis)+"." if basis else ""))

 sec(f"{c} market at a glance")
 order=["zhvi","mlp","sale_price","inventory","new_listings","pending","days_pending","price_cuts","sale_to_list","zori"]
 rows=[[METRICS[k][0],F(v[k],k),Y(v[k],k),day(v[k]["as_of"]) if v[k]["value"] is not None else "Unavailable"] for k in order]
 para("<!-- Render these labeled metrics as the Market at a glance stat grid. -->")
 para(table(["Zillow metric","Value","Year-over-year change","As of"],rows))

 sec(f"{c} home values and listings over the last 12 months")
 cols=["zhvi","mlp","sale_price","inventory","new_listings","days_pending","price_cuts"]
 para(table(["Month","Typical home value (ZHVI)","Median list price","Median sale price","For-sale inventory","New listings","Average days to pending","Listings with a price cut"],
   [[month(t["month"])]+[fmt(t[k],METRICS[k][1]) for k in cols] for t in d["trend"]]))
 para("Data Provided by Zillow Group.")
 para(f"### Chart: {c} home values, prices, and listings")
 para("<!-- Website implementation: render these charts with visible labels and attribution. -->")
 specs=[]
 for chart in d["charts"]:
  sp={k:x for k,x in chart.items() if k!="data"}
  sp["data"]="See the 12-month table above or the charts array in the companion JSON file."
  specs.append(sp)
 para("~~~json\n"+json.dumps({"charts":specs},indent=2,ensure_ascii=False)+"\n~~~")

 sec(f"{c} vs. Orange County vs. California")
 comps=d["comparisons"]
 para(table(["Zillow metric"]+[a["name"] for a in comps],
   [[METRICS[k][0]]+[dated(a["metrics"][k],k) for a in comps] for k in order]+
   [["Typical home value (ZHVI), year-over-year change"]+[Y(a["metrics"]["zhvi"],"zhvi") for a in comps],
    ["For-sale inventory, year-over-year change"]+[Y(a["metrics"]["inventory"],"inventory") for a in comps]]))

 sec(f"{c} home values by neighborhood")
 if d["neighborhoods"]:
  nk=["zhvi","sfr","mlp","inventory"]
  para(table(["Neighborhood","Typical home value (ZHVI)","Home value, year-over-year change","Single-family typical home value","Median list price","For-sale inventory"],
   [[link(n["name"],n["url"]),dated(n["metrics"]["zhvi"],"zhvi"),Y(n["metrics"]["zhvi"],"zhvi"),
     dated(n["metrics"]["sfr"],"sfr"),dated(n["metrics"]["mlp"],"mlp"),dated(n["metrics"]["inventory"],"inventory")] for n in d["neighborhoods"]]))
 else:
  para(f"Zillow's downloadable data doesn't include neighborhood figures for {c}. The ZIP-code table below shows local home values.")
 unmatched=[s for s in site["submarkets"] if not any(match_neighborhood(site,n["name"],s) for n in d["neighborhoods"])]
 if unmatched:
  links=[];seen=set()
  for s in unmatched:
   path=s["path"]
   if path in seen:continue
   seen.add(path)
   label="College Park and Mesa del Mar" if c=="Costa Mesa" and s["name"] in ("College Park","Mesa del Mar") else display_sub(site,s)
   links.append(link(label+" guide","https://propertytrue.com"+path))
  para("**Explore more neighborhood guides:** "+" · ".join(links))

 if d["zips"]:
  sec(f"{c} home values by ZIP code")
  zk=["zhvi","mlp","inventory","price_cuts","zori"]
  para(table(["ZIP code","Typical home value (ZHVI)","Home value, year-over-year change","Median list price","For-sale inventory","Listings with a price cut","Typical monthly rent"],
   [[z["zip"],dated(z["metrics"]["zhvi"],"zhvi"),Y(z["metrics"]["zhvi"],"zhvi")]+[dated(z["metrics"][k],k) for k in zk[1:]] for z in d["zips"]]))
  para("Data Provided by Zillow Group. ZIP-code boundaries don't exactly match city or neighborhood boundaries.")

 sec(f"{c} home values by property type")
 if any(v[k]["value"] is not None for k in ("sfr","condo")):
  para(table(["Property type","Typical home value (ZHVI)","Year-over-year change","As of"],
   [[label,F(v[k],k),Y(v[k],k),day(v[k]["as_of"])] for k,label in [("sfr","Single-family homes"),("condo","Condos and co-ops")]]))
  para("Zillow doesn't provide a separate townhouse series in these downloads.")
 else:
  para(f"Zillow doesn't provide separate property-type home values for {c}.")

 sec(f"{c} home price cuts")
 pc=v["price_cuts"]
 if pc["value"] is not None:
  s=f"In {when('price_cuts')}, **{F(pc,'price_cuts')} of listings** in {c} had a price cut."
  if pc["previous_year"] is not None:
   s+=f" A year earlier, the share was **{fmt(pc['previous_year'],'pct')}**."
  para(s)
  para(f"This compares each listing's price at the end of the month with its price at the beginning of the month.")
 else:
  para(f"Zillow price-cut data is unavailable for {c}.")

 sec(f"{c} housing context from government data")
 ce=d["census"]
 crows=[]
 for label,a in [(c,ce["area"]),("Orange County",ce["Orange County"]),("California",ce["California"])]:
  if a and (a.get("owner_estimated_median_value") is not None or a.get("median_gross_rent") is not None):
   crows.append([label,fmt(a.get("owner_estimated_median_value")),fmt(a.get("median_gross_rent"),"rent")])
 if crows:
  para(f"The U.S. Census Bureau's American Community Survey combines survey responses from **{ce['period']}**. These figures describe a longer period and aren't current monthly prices.")
  para(table(["Area","Median value estimated by homeowners","Median gross rent"],crows))
 if d["fhfa"]:
  para(table(["Area","FHFA House Price Index (purchase-only)","Index, year-over-year change","Quarter"],
   [[f["region"] if f["region"]!="Orange County metro division" else "Anaheim-Santa Ana-Irvine metro division",
     f"{f['index']:,.2f}",Y({"value":f["index"],"yoy_percent":f["yoy_percent"]},"zhvi"),
     f["quarter"][4:]+" "+f["quarter"][:4]] for f in d["fhfa"]]))

 sec("What it means for sellers")
 sellers=[]
 if v["inventory"]["value"] is not None:
  sellers.append(f"- **Price for the competition you have now.** {c} had {F(v['inventory'],'inventory')} homes for sale in {when('inventory')}, {moved(v['inventory'])}. I'd compare your home with similar homes nearby before choosing an asking price.")
 else:
  sellers.append(f"- **Start with similar homes nearby.** Compare your home's condition, size, and location with similar homes in {c} before choosing an asking price.")
 if pc["value"] is not None:
  sellers.append(f"- **Take the first asking price seriously.** {F(pc,'price_cuts')} of listings had a price cut in {when('price_cuts')}. A realistic starting price can help you avoid reducing it later.")
 else:
  sellers.append("- **Set a realistic starting price.** Compare similar homes before listing, and review interest during the first few weeks.")
 if v["sfr"]["value"] is not None and v["condo"]["value"] is not None:
  sellers.append(f"- **Compare the same kind of home.** As of {day(v['sfr']['as_of'])}, the typical single-family home value in {c} was {F(v['sfr'],'sfr')}. The typical condo value was {F(v['condo'],'condo')} as of {day(v['condo']['as_of'])}. Use the figure that matches your property.")
 else:
  sellers.append(f"- **Use citywide figures as a starting point.** The typical home value in {c} was {F(v['zhvi'],'zhvi')} as of {day(v['zhvi']['as_of'])}, but your home's size, condition, and location will affect its value.")
 para("\n".join(sellers))

 sec("What it means for buyers")
 buyers=[]
 if v["mlp"]["value"] is not None:
  buyers.append(f"- **Remember that an asking price isn't a selling price.** The median list price in {c} was {F(v['mlp'],'mlp')} in {when('mlp')}. Compare a home with similar properties and check its price history before deciding what to offer.")
 else:
  buyers.append(f"- **Compare asking prices with home values.** The typical home value in {c} was {F(v['zhvi'],'zhvi')}. Check each home's price history before deciding what to offer.")
 if v["days_pending"]["value"] is not None:
  buyers.append(f"- **Watch how quickly homes go under contract.** Homes in {c} took an average of {F(v['days_pending'],'days_pending')} to go pending in {when('days_pending')}. For a home that has been listed longer, ask about repairs and previous price changes.")
 else:
  buyers.append("- **Check how long a home has been listed.** Ask about repairs and previous price changes before making an offer.")
 if v["zori"]["value"] is not None:
  buyers.append(f"- **Compare the full cost of buying and renting.** Typical rent in {c} was {F(v['zori'],'zori')} as of {day(v['zori']['as_of'])}. For a purchase, budget for taxes, insurance, HOA dues, and repairs as well as the mortgage.")
 else:
  buyers.append("- **Budget for the full cost of owning.** Include taxes, insurance, HOA dues, and repairs as well as the mortgage.")
 para("\n".join(buyers))

 faq=[]
 if v["zhvi"]["value"] is not None:
  faq.append((f"What are {c} home values right now?",f"Zillow's typical home value in {c} was {F(v['zhvi'],'zhvi')} as of {day(v['zhvi']['as_of'])}, {moved(v['zhvi'])}."))
 if v["sale_price"]["value"] is not None:
  faq.append((f"What is the median home sale price in {c}?",f"Zillow's median sale price in {c} was {F(v['sale_price'],'sale_price')} in {when('sale_price')}, {moved(v['sale_price'])}."))
 if v["mlp"]["value"] is not None:
  faq.append((f"What is the median list price in {c}?",f"The median list price in {c} was {F(v['mlp'],'mlp')} in {when('mlp')}, {moved(v['mlp'])}, according to Zillow."))
 faq.append((f"Is {c} a buyer's or seller's market?",market(d)))
 if v["days_pending"]["value"] is not None:
  faq.append((f"How long do homes take to sell in {c}?",f"In {when('days_pending')}, homes in {c} took an average of {F(v['days_pending'],'days_pending')} to go under contract, among homes that went pending that month, according to Zillow. This doesn't include the time needed to close."))
 if v["zori"]["value"] is not None:
  faq.append((f"How much is rent in {c}?",f"Zillow's typical rent in {c} was {F(v['zori'],'zori')} as of {day(v['zori']['as_of'])}, {moved(v['zori'])}."))
 if len(faq)<5 and pc["value"] is not None:
  faq.append((f"What share of {c} listings had a price cut?",f"In {when('price_cuts')}, {F(pc,'price_cuts')} of listings in {c} had a price cut, according to Zillow."))
 if len(faq)<5:
  candidates=[]
  if v["inventory"]["value"] is not None:
   candidates.append((f"How many homes are for sale in {c}?",f"Zillow counted {F(v['inventory'],'inventory')} unique for-sale listings that were active at some point in {c} in {when('inventory')}, {moved(v['inventory'])}. This count is rounded."))
  if v["sfr"]["value"] is not None:
   candidates.append((f"What are single-family homes worth in {c}?",f"Zillow's typical value for a single-family home in {c} was {F(v['sfr'],'sfr')} as of {day(v['sfr']['as_of'])}, {moved(v['sfr'])}."))
  census=d["census"]["area"].get("owner_estimated_median_value")
  if census is not None:
   candidates.append((f"How much do {c} homeowners estimate their homes are worth?",f"The median value estimated by {c} homeowners was {fmt(census)}, based on the U.S. Census Bureau's American Community Survey for {d['census']['period']}. This is a survey estimate covering several years, not a current sale price."))
  rent=d["census"]["area"].get("median_gross_rent")
  if rent is not None:
   candidates.append((f"What is the median rent in {c}?",f"Median gross rent in {c} was {fmt(rent,'rent')}, according to the U.S. Census Bureau's American Community Survey for {d['census']['period']}."))
  if d["fhfa"]:
   f=d["fhfa"][0]
   candidates.append(("How have Orange County home prices changed?",f"FHFA's purchase-only House Price Index for the Anaheim-Santa Ana-Irvine metro division was {f['index']:.2f} in {f['quarter'][:4]} Q{f['quarter'][-1]}, {'up' if f['yoy_percent']>=0 else 'down'} {abs(f['yoy_percent']):.1f}% from a year earlier."))
  for item in candidates:
   if len(faq)>=5:break
   faq.append(item)
 sec(f"{c} housing market FAQ")
 for q,a in faq:
  para("### "+q);para(a)
 para(faq_schema(faq).rstrip())

 sec(f"What's my {c} home worth?")
 para(f"Every home is different. Enter your address, condition, and size to get an automated estimate for your {c} home. It's an estimate, not an appraisal.")
 hv=site.get("home_value_url") or site["url"]
 para(f"**[What's my {c} home worth?]({hv})**")
 sec("Get the monthly report by email")
 para(f"Get the {c} housing numbers once a month. No pressure to buy or sell.")
 para("<!-- Proposed signup form. Connect to a monthly-report email subscription before publishing. -->")
 para('<form id="monthly-report" aria-label="Monthly housing report signup">\n'
      '  <label for="monthly-report-email">Email address</label>\n'
      '  <input id="monthly-report-email" name="email" type="email" autocomplete="email" required>\n'
      f'  <input type="hidden" name="city" value="{c}">\n'
      '  <button type="submit">Get the monthly report by email</button>\n'
      '</form>')

 sec("Methodology and sources")
 used={k for k in d["sources"]}
 # Exclude neighborhood files for cities without neighborhood data.
 if not d["neighborhoods"]:
  used={k for k in used if not k.endswith("_Neighborhood")}
 para(sources_text(d,used))
 para("Zillow's Home Value Index (ZHVI) tracks typical values for middle-tier homes, using a smoothed, seasonally adjusted series. Zillow's Observed Rent Index (ZORI) is a typical rent index, not a median rent. The median list price is the asking price in the middle of listed homes; the median sale price is the middle price of sold homes. Listing counts, list prices, days to pending, and price cuts use Zillow's smoothed series, and counts are rounded. Sale prices and sale-to-list ratios use the unsmoothed monthly series and may be reported a month later.")
 para("For-sale inventory counts unique listings that were active at some point during the month. Days to pending ends when a home goes under contract. Year-over-year changes compare each figure with the same month a year earlier; changes in percentages are shown in percentage points. The Census median home value is based on what homeowners estimate their homes are worth. The FHFA House Price Index measures changes in single-family home prices; it isn't a dollar price.")
 para(terms_text(d))
 para("Individual homes can differ from these area-wide figures. Data providers may revise earlier figures. This report isn't an appraisal or a forecast.")
 para(f"**Updated monthly.** Next update: **{day(d['next_update'])}** (target date, once Zillow publishes the next month's data).")
 return "\n".join(L).rstrip()+"\n"

def render_submarket(d,s):
 c=d["city"];name=display_sub(d["site"],s);m=month(d["report_month"])
 direct=next((n for n in d["neighborhoods"] if match_neighborhood(d["site"],n["name"],s)),None)
 L=[]
 def para(t=""):L.extend([t,""])
 path=s["path"]
 # Nested Mesa Verde streets can use parent neighborhood data, clearly labeled.
 parent=None
 if not direct and c=="Costa Mesa" and path.startswith("/costamesa/mesa-verde/"):
  parent=next((n for n in d["neighborhoods"] if n["name"]=="Mesa Verde"),None)
 para(f"<!-- Draft for https://propertytrue.com{path} -->")
 faq=[]
 if direct:
  v=direct["metrics"];basis="neighborhood"
  intro=[]
  if v["zhvi"]["value"] is not None:
   intro.append(f"The typical home value in **{name}**, {c}, was **{F(v['zhvi'],'zhvi')}** as of {day(v['zhvi']['as_of'])}, {moved(v['zhvi'])}, according to Zillow.")
  city=d["current"]["zhvi"]
  if city["value"] is not None:
   intro.append(f"For {c} overall, the typical home value was {F(city,'zhvi')} as of {day(city['as_of'])}.")
  if v["mlp"]["value"] is not None:
   intro.append(f"The median list price in {name} was {F(v['mlp'],'mlp')} in {month(v['mlp']['as_of'])}.")
  para(f"## {name} housing market — {m}")
  para(" ".join(intro))
  para(table(["Zillow metric","Value","Year-over-year change","As of"],
   [[METRICS[k][0],F(v[k],k),Y(v[k],k),day(v[k]["as_of"])] for k in ("zhvi","sfr","condo","mlp","inventory") if v[k]["value"] is not None]))
  hist=v["zhvi"]["history"]
  if hist:
   para(f"### {name} home values over the last 12 months")
   para(table(["Month","Typical home value (ZHVI)"],[[month(h["month"]),fmt(h["value"])] for h in hist]))
  if v["zhvi"]["value"] is not None:
   faq.append((f"What are {name} home values right now?",f"Zillow's typical home value in {name}, {c}, was {F(v['zhvi'],'zhvi')} as of {day(v['zhvi']['as_of'])}, {moved(v['zhvi'])}."))
  used=["zhvi_Neighborhood","sfr_Neighborhood","condo_Neighborhood","mlp_Neighborhood","inventory_Neighborhood","zhvi_City"]
 else:
  usable=[z for z in d["zips"] if any(z["metrics"][k]["value"] is not None for k in ("zhvi","zori","mlp"))]
  if not usable:return None,None
  basis="citywide ZIP-code context"
  para(f"## {name} area housing market — {m}")
  para(f"Zillow doesn't publish neighborhood-specific home values for {name}. "
       f"The figures below cover the ZIP codes Zillow assigns to {c if c!='Corona del Mar' else 'Corona del Mar'} "
       f"and provide broader context; they are not estimates for {name} itself.")
  if c=="Corona del Mar":
   L[-2]=L[-2].replace("the ZIP codes Zillow assigns to Corona del Mar","ZIP code 92625, used here for Corona del Mar")
  para(table(["ZIP code","Typical home value (ZHVI)","Home value, year-over-year change","Median list price","For-sale inventory","Typical monthly rent"],
   [[z["zip"],dated(z["metrics"]["zhvi"],"zhvi"),Y(z["metrics"]["zhvi"],"zhvi"),dated(z["metrics"]["mlp"],"mlp"),
     dated(z["metrics"]["inventory"],"inventory"),dated(z["metrics"]["zori"],"zori")] for z in usable]))
  withval=[z for z in usable if z["metrics"]["zhvi"]["value"] is not None]
  if withval:
   parts=[f"{F(z['metrics']['zhvi'],'zhvi')} in {z['zip']} ({month(z['metrics']['zhvi']['as_of'])})" for z in withval]
   faq.append((f"What are home values in the area around {name}?",
      f"Zillow doesn't publish a separate home value for {name}. Its typical ZIP-code home values were "+", ".join(parts[:-1])+(" and " if len(parts)>1 else "")+parts[-1]+". These figures cover the entire ZIP code or codes, not just this neighborhood."))
  used=["zhvi_Zip","mlp_Zip","inventory_Zip","zori_Zip"]
 for q,a in faq:
  para("### "+q);para(a)
 if faq:para(faq_schema(faq).rstrip())
 para(f"[Read the full {c} housing market report]({d['site']['url']}) · [What's my home worth?]({d['site'].get('home_value_url') or d['site']['url']})")
 para("### Sources and usage terms")
 # Correclty identify Corona del Mar parent city source.
 if c=="Corona del Mar":used=[k for k in used if k!="zhvi_City"]
 para(sources_text(d,set(used)))
 para(terms_text(d,only_zillow=True))
 para(f"**Updated monthly.** Next update: **{day(d['next_update'])}**.")
 chart=None
 if direct:
  chart={"id":"neighborhood-home-values","type":"line","title":f"{name} typical home value",
         "x":{"field":"date","label":"Month end"},"y":{"label":"US dollars"},
         "data":[{"date":h["date"] or h["month"],"zhvi":h["value"]} for h in direct["metrics"]["zhvi"]["history"]],
         "attribution":"Data Provided by Zillow Group."}
 return "\n".join(L).rstrip()+"\n",{"name":name,"url":"https://propertytrue.com"+path,"basis":basis,
    "neighborhood":direct,"zips":d["zips"] if not direct else [],"faq":[{"question":q,"answer":a} for q,a in faq],"chart":chart}
