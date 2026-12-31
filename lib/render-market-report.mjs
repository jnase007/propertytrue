/**
 * Render monthly market-report HTML and JSON-LD from pipeline JSON.
 * Missing metrics are omitted. Numbers stay labeled.
 */

export const ZILLOW_RESEARCH = "https://www.zillow.com/research/data/";
export const FHFA_HPI = "https://www.fhfa.gov/data/hpi";
export const CENSUS_ACS = "https://www.census.gov/programs-surveys/acs";

const METRIC_ORDER = [
  ["zhvi", "Typical home value (ZHVI)", "money"],
  ["mlp", "Median list price", "money"],
  ["sale_price", "Median sale price", "money"],
  ["inventory", "For-sale inventory", "count"],
  ["new_listings", "New listings", "count"],
  ["pending", "Newly pending listings", "count"],
  ["days_pending", "Average days to pending", "days"],
  ["price_cuts", "Share of listings with a price cut", "pct"],
  ["sale_to_list", "Median sale-to-list ratio", "pct"],
  ["zori", "Typical monthly rent (ZORI)", "rent"],
  ["sfr", "Single-family typical home value (ZHVI)", "money"],
  ["condo", "Condo typical home value (ZHVI)", "money"],
];

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function monthLabel(value) {
  if (!value) return "";
  const [year, month] = value.slice(0, 7).split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return date.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function dayLabel(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return date.toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function hasValue(metric) {
  return metric && metric.value !== null && metric.value !== undefined && metric.value !== "";
}

export function formatMetric(value, kind) {
  if (value === null || value === undefined || value === "") return null;
  if (kind === "money") return `$${Math.round(value).toLocaleString("en-US")}`;
  if (kind === "count") return `${Math.round(value).toLocaleString("en-US")} listings`;
  if (kind === "pct") return `${Number(value).toFixed(1)}%`;
  if (kind === "days") return `${Number(value).toFixed(1).replace(/\.0$/, "")} days`;
  if (kind === "rent") return `$${Math.round(value).toLocaleString("en-US")} per month`;
  return String(value);
}

function yoyText(metric, kind) {
  if (!hasValue(metric)) return null;
  if (kind === "pct" || kind === "days") {
    const diff = metric.yoy_difference;
    if (diff === null || diff === undefined) return null;
    if (Math.abs(diff) < 0.05) return "Unchanged from a year earlier";
    const unit = kind === "pct" ? " percentage points" : " days";
    return `${diff > 0 ? "+" : "−"}${Math.abs(diff).toFixed(1)}${unit} vs. a year earlier`;
  }
  const pct = metric.yoy_percent;
  if (pct === null || pct === undefined) return null;
  if (Math.abs(pct) < 0.05) return "Unchanged from a year earlier";
  return `${pct > 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}% vs. a year earlier`;
}

function metricEntries(current) {
  return METRIC_ORDER.filter(([key]) => hasValue(current?.[key])).map(([key, label, kind]) => ({
    key,
    label,
    kind,
    metric: current[key],
  }));
}

function summarySentence(city, current, reportMonth) {
  const zhvi = current?.zhvi;
  if (!hasValue(zhvi)) {
    return `${city} monthly housing figures are published below from Zillow Research, with government context where available.`;
  }
  const value = formatMetric(zhvi.value, "money");
  const asOf = dayLabel(zhvi.as_of) || monthLabel(reportMonth);
  const yoy = zhvi.yoy_percent;
  let change = "";
  if (yoy !== null && yoy !== undefined) {
    if (Math.abs(yoy) < 0.05) change = ", unchanged from a year earlier";
    else change = `, ${yoy > 0 ? "up" : "down"} ${Math.abs(yoy).toFixed(1)}% from a year earlier`;
  }
  return `The typical home value in ${city} was ${value} as of ${asOf}${change}, according to Zillow.`;
}

function sparkline(history, label) {
  const points = (history || []).filter((row) => row && row.value !== null && row.value !== undefined);
  if (points.length < 2) return "";
  const values = points.map((row) => Number(row.value));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = 640;
  const height = 180;
  const pad = 16;
  const coords = values.map((value, index) => {
    const x = pad + (index * (width - pad * 2)) / (values.length - 1);
    const y = height - pad - ((value - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `<figure class="cm-market-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}"><polyline fill="none" stroke="#1a4fbf" stroke-width="3" points="${coords.join(" ")}" /></svg><figcaption>${esc(label)}. Data Provided by <a href="${ZILLOW_RESEARCH}">Zillow Group</a>.</figcaption></figure>`;
}

function table(headers, rows) {
  if (!rows.length) return "";
  return `<div class="cm-table-wrap"><table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div>`;
}

function faqItems(city, current, reportMonth) {
  const items = [];
  if (hasValue(current.zhvi)) {
    items.push([
      `What are ${city} home values right now?`,
      `Zillow's typical home value in ${city} was ${formatMetric(current.zhvi.value, "money")} as of ${dayLabel(current.zhvi.as_of)}${
        current.zhvi.yoy_percent == null
          ? "."
          : `, ${current.zhvi.yoy_percent >= 0 ? "up" : "down"} ${Math.abs(current.zhvi.yoy_percent).toFixed(1)}% from a year earlier.`
      }`,
    ]);
  }
  if (hasValue(current.sale_price)) {
    items.push([
      `What is the median home sale price in ${city}?`,
      `Zillow's median sale price in ${city} was ${formatMetric(current.sale_price.value, "money")} in ${monthLabel(current.sale_price.as_of)}.`,
    ]);
  }
  if (hasValue(current.mlp)) {
    items.push([
      `What is the median list price in ${city}?`,
      `The median list price in ${city} was ${formatMetric(current.mlp.value, "money")} in ${monthLabel(current.mlp.as_of)}, according to Zillow.`,
    ]);
  }
  if (hasValue(current.days_pending)) {
    items.push([
      `How long do homes take to go pending in ${city}?`,
      `In ${monthLabel(current.days_pending.as_of)}, homes in ${city} took an average of ${formatMetric(current.days_pending.value, "days")} to go under contract, according to Zillow.`,
    ]);
  }
  if (hasValue(current.zori)) {
    items.push([
      `How much is rent in ${city}?`,
      `Zillow's typical rent in ${city} was ${formatMetric(current.zori.value, "rent")} as of ${dayLabel(current.zori.as_of)}.`,
    ]);
  }
  if (!items.length) {
    items.push([
      `What housing data is published for ${city}?`,
      `${city} figures on this page come from Zillow Research for ${monthLabel(reportMonth)}. Metrics that Zillow did not publish are left off.`,
    ]);
  }
  return items;
}

export function faqJsonLd(faq, url) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#market-faq`,
    mainEntity: faq.map(([name, text]) => ({
      "@type": "Question",
      name,
      acceptedAnswer: { "@type": "Answer", text },
    })),
  };
}

export function datasetJsonLd(report) {
  const city = report.city;
  const url = report.site?.url || report.url;
  const month = report.report_month;
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${url}#monthly-market-report`,
    name: `${city} monthly housing market report`,
    description: `${city} housing-market figures for ${monthLabel(month)}, compiled from Zillow Research with FHFA and Census context where those series are published.`,
    url,
    temporalCoverage: month,
    dateModified: (report.generated_at || "").slice(0, 10) || month,
    creator: {
      "@type": "Organization",
      "@id": "https://propertytrue.com/#organization",
      name: "PropertyTrue",
      url: "https://propertytrue.com/",
    },
    isBasedOn: [ZILLOW_RESEARCH, FHFA_HPI, CENSUS_ACS],
    citation: [
      { "@type": "CreativeWork", name: "Zillow Research", url: ZILLOW_RESEARCH },
      { "@type": "CreativeWork", name: "FHFA House Price Index", url: FHFA_HPI },
      { "@type": "CreativeWork", name: "U.S. Census Bureau ACS", url: CENSUS_ACS },
    ],
    variableMeasured: metricEntries(report.current).map((entry) => entry.label),
  };
}

function attributionHtml(report) {
  const bits = [
    `Data Provided by <a href="${ZILLOW_RESEARCH}">Zillow Group</a>.`,
  ];
  if (report.fhfa?.length) bits.push(`Source: FHFA HPI®.`);
  if (report.census?.period) bits.push(`Census figures: U.S. Census Bureau, ACS ${esc(report.census.period)}.`);
  return `<p class="cm-market-attrib">${bits.join(" ")}</p>`;
}

function sourcesHtml(report) {
  const items = [];
  for (const [key, source] of Object.entries(report.sources || {})) {
    if (!source?.url) continue;
    const label = source.label || source.name || `Zillow Research, ${key.replaceAll("_", " ")}`;
    const updated = source.file_last_modified ? source.file_last_modified.slice(0, 10) : source.updated;
    items.push(`<li><a href="${esc(source.url)}">${esc(label)}</a>${updated ? `, file updated ${esc(updated)}` : ""}</li>`);
  }
  if (report.fhfa?.length) {
    items.push(`<li><a href="${FHFA_HPI}">FHFA House Price Index</a>. Source: FHFA HPI®.</li>`);
  }
  if (report.census?.period) {
    items.push(`<li><a href="${CENSUS_ACS}">U.S. Census Bureau American Community Survey</a>, ${esc(report.census.period)}.</li>`);
  }
  return `<div class="cm-market-sources"><h2>Sources and methodology</h2><p class="cm-h2-answer">These figures are labeled monthly or survey estimates. They are not a price for any one home.</p>${attributionHtml(report)}<ul class="cm-list">${items.join("")}</ul><p class="cm-fine">Zillow ZHVI estimates the typical value of middle-tier homes. Median sale price reflects homes that sold. Inventory, list price, days to pending, and price cuts are Zillow listing measures. Missing series are omitted rather than shown as zero.</p></div>`;
}

export function renderCityReport(report) {
  const city = report.city;
  const current = report.current || {};
  const month = report.report_month;
  const asOf = `As of ${monthLabel(month)} · Sources: Zillow${report.fhfa?.length ? ", FHFA" : ""}${report.census?.period ? ", Census" : ""}`;
  const metrics = metricEntries(current);
  const faq = faqItems(city, current, month);
  const summary = summarySentence(city, current, month);

  const grid = metrics
    .map((entry) => {
      const value = formatMetric(entry.metric.value, entry.kind);
      const yoy = yoyText(entry.metric, entry.kind);
      const dated = dayLabel(entry.metric.as_of);
      return `<article class="cm-market-metric"><h3>${esc(entry.label)}</h3><p class="cm-market-value">${esc(value)}</p>${
        yoy ? `<p class="cm-fine">${esc(yoy)}</p>` : ""
      }${dated ? `<p class="cm-fine">As of ${esc(dated)}</p>` : ""}</article>`;
    })
    .join("");

  const trendRows = (report.trend || []).map((row) => {
    const cells = [esc(monthLabel(row.month))];
    for (const [key, , kind] of METRIC_ORDER.filter(([metricKey]) =>
      ["zhvi", "mlp", "sale_price", "inventory", "new_listings", "days_pending", "price_cuts"].includes(metricKey),
    )) {
      if (!(report.trend || []).some((item) => item[key] !== null && item[key] !== undefined)) continue;
      const formatted = formatMetric(row[key], kind);
      cells.push(formatted ? esc(formatted) : "");
    }
    return cells;
  });
  const trendHeaders = ["Month"];
  for (const [key, label] of METRIC_ORDER.filter(([metricKey]) =>
    ["zhvi", "mlp", "sale_price", "inventory", "new_listings", "days_pending", "price_cuts"].includes(metricKey),
  )) {
    if ((report.trend || []).some((item) => item[key] !== null && item[key] !== undefined)) trendHeaders.push(label);
  }

  const comparisonRows = [];
  const comparisonMetrics = METRIC_ORDER.filter(([key]) =>
    (report.comparisons || []).some((area) => hasValue(area.metrics?.[key])),
  );
  for (const [key, label, kind] of comparisonMetrics) {
    const row = [esc(label)];
    for (const area of report.comparisons || []) {
      const metric = area.metrics?.[key];
      if (!hasValue(metric)) {
        row.push("");
        continue;
      }
      row.push(`${esc(formatMetric(metric.value, kind))} (${esc(monthLabel(metric.as_of))})`);
    }
    if (row.slice(1).some(Boolean)) comparisonRows.push(row);
  }
  const comparisonHeaders = ["Zillow metric", ...(report.comparisons || []).map((area) => area.name)];

  const neighborhoodRows = (report.neighborhoods || [])
    .map((hood) => {
      const zhvi = hood.metrics?.zhvi || hood.zhvi;
      if (!hasValue(zhvi) && !hasValue(hood.metrics?.mlp)) return null;
      const name = hood.url ? `<a href="${esc(hood.url.replace("https://propertytrue.com", ""))}">${esc(hood.name)}</a>` : esc(hood.name);
      return [
        name,
        hasValue(zhvi) ? esc(formatMetric(zhvi.value, "money")) : "",
        hasValue(hood.metrics?.mlp) ? esc(formatMetric(hood.metrics.mlp.value, "money")) : "",
      ];
    })
    .filter(Boolean);

  const zipRows = (report.zips || [])
    .map((zip) => {
      const zhvi = zip.metrics?.zhvi;
      if (!hasValue(zhvi) && !hasValue(zip.metrics?.zori) && !hasValue(zip.metrics?.inventory)) return null;
      return [
        esc(zip.zip),
        hasValue(zhvi) ? `${esc(formatMetric(zhvi.value, "money"))} (${esc(monthLabel(zhvi.as_of))})` : "",
        hasValue(zip.metrics?.mlp) ? esc(formatMetric(zip.metrics.mlp.value, "money")) : "",
        hasValue(zip.metrics?.inventory) ? esc(formatMetric(zip.metrics.inventory.value, "count")) : "",
        hasValue(zip.metrics?.zori) ? esc(formatMetric(zip.metrics.zori.value, "rent")) : "",
      ];
    })
    .filter(Boolean);

  const subLinks = (report.site?.submarkets || [])
    .map((item) => `<a href="${esc(item.path)}">${esc(item.name)} guide</a>`)
    .join("");

  const seller = [];
  if (hasValue(current.inventory)) {
    seller.push(`<li><strong>Price against current inventory.</strong> ${esc(city)} had ${esc(formatMetric(current.inventory.value, "count"))} for sale in ${esc(monthLabel(current.inventory.as_of))}.</li>`);
  }
  if (hasValue(current.price_cuts)) {
    seller.push(`<li><strong>Watch price cuts.</strong> ${esc(formatMetric(current.price_cuts.value, "pct"))} of listings had a price cut in ${esc(monthLabel(current.price_cuts.as_of))}.</li>`);
  }
  if (hasValue(current.sfr) || hasValue(current.condo)) {
    const bits = [];
    if (hasValue(current.sfr)) bits.push(`single-family typical value ${formatMetric(current.sfr.value, "money")}`);
    if (hasValue(current.condo)) bits.push(`condo typical value ${formatMetric(current.condo.value, "money")}`);
    seller.push(`<li><strong>Compare the same property type.</strong> ${esc(bits.join("; "))}.</li>`);
  }

  const buyer = [];
  if (hasValue(current.mlp)) {
    buyer.push(`<li><strong>An asking price is not a selling price.</strong> The median list price was ${esc(formatMetric(current.mlp.value, "money"))} in ${esc(monthLabel(current.mlp.as_of))}.</li>`);
  }
  if (hasValue(current.days_pending)) {
    buyer.push(`<li><strong>Check time to pending.</strong> Homes took an average of ${esc(formatMetric(current.days_pending.value, "days"))} to go under contract in ${esc(monthLabel(current.days_pending.as_of))}.</li>`);
  }
  if (hasValue(current.zori)) {
    buyer.push(`<li><strong>Compare rent and ownership costs.</strong> Typical rent was ${esc(formatMetric(current.zori.value, "rent"))} as of ${esc(dayLabel(current.zori.as_of))}.</li>`);
  }

  const census = report.census;
  let censusHtml = "";
  if (census?.area || census?.["Orange County"] || census?.California) {
    const rows = [];
    for (const [name, area] of [
      [city, census.area],
      ["Orange County", census["Orange County"]],
      ["California", census.California],
    ]) {
      if (!area) continue;
      const value = area.owner_estimated_median_value;
      const rent = area.median_gross_rent;
      if (value == null && rent == null) continue;
      rows.push([
        esc(name),
        value == null ? "" : esc(`$${Math.round(value).toLocaleString("en-US")}`),
        rent == null ? "" : esc(`$${Math.round(rent).toLocaleString("en-US")} per month`),
      ]);
    }
    if (rows.length) {
      censusHtml = `<h2>${esc(city)} housing context from government data</h2><p class="cm-h2-answer">Census ACS figures describe a multi-year survey window and are not current monthly prices.</p>${table(
        ["Area", "Median value estimated by homeowners", "Median gross rent"],
        rows,
      )}`;
    }
  }

  let fhfaHtml = "";
  if (report.fhfa?.length) {
    const rows = report.fhfa
      .filter((row) => row.index != null)
      .map((row) => [
        esc(row.region),
        esc(String(row.index)),
        row.yoy_percent == null ? "" : esc(`${row.yoy_percent > 0 ? "+" : "−"}${Math.abs(row.yoy_percent).toFixed(1)}%`),
        esc(row.quarter || ""),
      ]);
    if (rows.length) {
      fhfaHtml = `<h2>FHFA House Price Index</h2><p class="cm-h2-answer">The FHFA index tracks purchase prices over time for the metro division and California. Source: FHFA HPI®.</p>${table(
        ["Area", "FHFA HPI", "Year-over-year change", "Quarter"],
        rows,
      )}`;
    }
  }

  const html = `<section class="cm-section" id="monthly-market-report" data-section="Market report" data-market-report="published"><div class="cm-wrap"><div class="cm-kicker">Monthly market report</div><h2>${esc(city)} housing market report</h2><p class="cm-h2-answer">${esc(summary)}</p><p class="cm-market-asof">${esc(asOf)}</p>${attributionHtml(report)}<p class="cm-fine">Updated monthly. Report month: ${esc(monthLabel(month))}. Next update: ${esc(dayLabel(report.next_update) || "the 20th")}.</p><h2>${esc(city)} market at a glance</h2><p class="cm-h2-answer">Each figure below is labeled with its Zillow metric name and as-of date.</p><div class="cm-market-metrics">${grid}</div><h2>${esc(city)} home values and listings over the last 12 months</h2><p class="cm-h2-answer">The table and chart show the published monthly series for ${esc(city)}. Months or metrics without a published value are left blank.</p>${table(trendHeaders, trendRows)}${sparkline(current.zhvi?.history, `${city} typical home value (ZHVI), last 12 months`)}${
    comparisonRows.length
      ? `<h2>${esc(city)} vs. Orange County vs. California</h2><p class="cm-h2-answer">These comparisons use the same Zillow metrics for the city, Orange County, and California.</p>${table(comparisonHeaders, comparisonRows)}`
      : ""
  }${
    neighborhoodRows.length
      ? `<h2>${esc(city)} home values by neighborhood</h2><p class="cm-h2-answer">Neighborhood figures link to the existing PropertyTrue guides.</p>${table(["Neighborhood", "Typical home value (ZHVI)", "Median list price"], neighborhoodRows)}`
      : subLinks
        ? `<h2>${esc(city)} neighborhood guides</h2><p class="cm-h2-answer">Zillow does not publish a neighborhood series for every ${esc(city)} guide. Open a neighborhood page for the local section, or use the ZIP-code table when it is available.</p><p class="cm-related">${subLinks}</p>`
        : ""
  }${
    zipRows.length
      ? `<h2>${esc(city)} home values by ZIP code</h2><p class="cm-h2-answer">ZIP-code figures cover the whole ZIP code, which may not match city or neighborhood boundaries.</p>${table(["ZIP code", "Typical home value (ZHVI)", "Median list price", "For-sale inventory", "Typical monthly rent"], zipRows)}${attributionHtml(report)}`
      : ""
  }${censusHtml}${fhfaHtml}${
    seller.length ? `<h2>What it means for sellers</h2><p class="cm-h2-answer">These notes use only the labeled figures published on this page.</p><ul class="cm-list">${seller.join("")}</ul>` : ""
  }${
    buyer.length ? `<h2>What it means for buyers</h2><p class="cm-h2-answer">These notes use only the labeled figures published on this page.</p><ul class="cm-list">${buyer.join("")}</ul>` : ""
  }<h2>${esc(city)} housing market FAQ</h2><p class="cm-h2-answer">These answers match the FAQ structured data on this page.</p><div class="cm-faq">${faq
    .map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)
    .join("")}</div>${sourcesHtml(report)}</div></section>`;

  return { html, faq, summary };
}

export function renderNeighborhoodReport(sub, cityReport) {
  const name = sub.name;
  const city = sub.city || cityReport?.city || "";
  const month = sub.report_month || cityReport?.report_month;
  const neighborhood = sub.neighborhood;
  const metrics = neighborhood?.metrics || {};
  const faq = [];
  let summary = "";
  if (hasValue(metrics.zhvi)) {
    const yoy = metrics.zhvi.yoy_percent;
    let change = "";
    if (yoy !== null && yoy !== undefined) {
      change = Math.abs(yoy) < 0.05 ? ", unchanged from a year earlier" : `, ${yoy > 0 ? "up" : "down"} ${Math.abs(yoy).toFixed(1)}% from a year earlier`;
    }
    summary = `The typical home value in ${name}${city ? `, ${city}` : ""} was ${formatMetric(metrics.zhvi.value, "money")} as of ${dayLabel(metrics.zhvi.as_of)}${change}, according to Zillow.`;
    faq.push([`What are ${name} home values right now?`, summary]);
  } else if (sub.zips?.length) {
    summary = `Zillow does not publish a separate neighborhood series for ${name}. The ZIP-code figures below are broader context, not an estimate for ${name} itself.`;
    faq.push([`What are home values in the area around ${name}?`, summary]);
  } else {
    summary = `${name} does not have a published Zillow neighborhood series this month.`;
    faq.push([`What housing data is published for ${name}?`, summary]);
  }

  const grid = metricEntries(metrics)
    .map((entry) => {
      const value = formatMetric(entry.metric.value, entry.kind);
      const yoy = yoyText(entry.metric, entry.kind);
      return `<article class="cm-market-metric"><h3>${esc(entry.label)}</h3><p class="cm-market-value">${esc(value)}</p>${
        yoy ? `<p class="cm-fine">${esc(yoy)}</p>` : ""
      }<p class="cm-fine">As of ${esc(dayLabel(entry.metric.as_of))}</p></article>`;
    })
    .join("");

  const zipRows = (sub.zips || [])
    .map((zip) => {
      const zhvi = zip.metrics?.zhvi;
      if (!hasValue(zhvi) && !hasValue(zip.metrics?.inventory) && !hasValue(zip.metrics?.zori)) return null;
      return [
        esc(zip.zip),
        hasValue(zhvi) ? `${esc(formatMetric(zhvi.value, "money"))} (${esc(monthLabel(zhvi.as_of))})` : "",
        hasValue(zip.metrics?.inventory) ? esc(formatMetric(zip.metrics.inventory.value, "count")) : "",
        hasValue(zip.metrics?.zori) ? esc(formatMetric(zip.metrics.zori.value, "rent")) : "",
      ];
    })
    .filter(Boolean);

  const cityPath = cityReport?.site?.path || "";
  const html = `<section class="cm-section" id="monthly-market-report" data-section="Market report" data-market-report="published"><div class="cm-wrap"><div class="cm-kicker">Monthly market report</div><h2>${esc(name)} housing market</h2><p class="cm-h2-answer">${esc(summary)}</p><p class="cm-market-asof">As of ${esc(monthLabel(month))} · Sources: Zillow</p><p class="cm-market-attrib">Data Provided by <a href="${ZILLOW_RESEARCH}">Zillow Group</a>.</p>${
    grid ? `<div class="cm-market-metrics">${grid}</div>` : ""
  }${
    hasValue(metrics.zhvi) ? sparkline(metrics.zhvi.history, `${name} typical home value (ZHVI), last 12 months`) : ""
  }${
    zipRows.length
      ? `<h2>${esc(name)} ZIP-code context</h2><p class="cm-h2-answer">These ZIP-code figures are not a neighborhood-only estimate.</p>${table(["ZIP code", "Typical home value (ZHVI)", "For-sale inventory", "Typical monthly rent"], zipRows)}`
      : ""
  }<h2>${esc(name)} housing market FAQ</h2><p class="cm-h2-answer">These answers match the FAQ structured data on this page.</p><div class="cm-faq">${faq
    .map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)
    .join("")}</div><p class="cm-related">${cityPath ? `<a href="${esc(cityPath)}#monthly-market-report">Read the full ${esc(city)} housing market report</a>` : ""}</p></div></section>`;

  return { html, faq, summary };
}
