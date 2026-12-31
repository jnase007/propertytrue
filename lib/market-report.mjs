/**
 * Reusable monthly market-report pattern for city pages.
 * Later Redfin/Zillow drops should replace the data object, not invent a new layout.
 */

export const REDFIN_DATA_CENTER = "https://www.redfin.com/news/data-center/";
export const ZILLOW_RESEARCH = "https://www.zillow.com/research/data/";

const PLACEHOLDER = "Pending monthly data drop";

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function metricValue(value) {
  if (value === null || value === undefined || value === "") return PLACEHOLDER;
  return String(value);
}

export function asOfLine(report) {
  return `As of ${report.asOfMonth} ${report.asOfYear} · Sources: Redfin, Zillow`;
}

export function marketReportDatasetJsonLd(report) {
  const pending = report.status !== "published";
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${report.url}#monthly-market-report`,
    name: report.datasetName,
    description: report.datasetDescription,
    url: report.url,
    temporalCoverage: report.temporalCoverage,
    dateModified: report.dateModified,
    creator: {
      "@type": "Organization",
      "@id": "https://propertytrue.com/#organization",
      name: "PropertyTrue",
      url: "https://propertytrue.com/",
    },
    isBasedOn: [REDFIN_DATA_CENTER, ZILLOW_RESEARCH],
    citation: [
      {
        "@type": "CreativeWork",
        name: "Redfin Data Center",
        url: REDFIN_DATA_CENTER,
      },
      {
        "@type": "CreativeWork",
        name: "Zillow Research",
        url: ZILLOW_RESEARCH,
      },
    ],
    variableMeasured: [
      "Median sale price",
      "Days on market",
      "Inventory",
      "Year-over-year price change",
      "Share of listings with a price cut",
    ],
    measurementTechnique: pending
      ? "Placeholder slot for a later monthly drop built from public Redfin Data Center and Zillow Research figures. No values are published yet."
      : "Monthly figures compiled from public Redfin Data Center and Zillow Research releases.",
  };
}

export function marketReportJsonLdScript(report) {
  return `<script type="application/ld+json" id="propertytrue-market-dataset">${JSON.stringify(marketReportDatasetJsonLd(report))}</script>`;
}

function metricCard(label, value, answer) {
  return `<article class="cm-market-metric"><h2>${esc(label)}</h2><p class="cm-h2-answer">${esc(answer)}</p><p class="cm-market-value">${esc(metricValue(value))}</p></article>`;
}

export function marketReportSectionHtml(report) {
  const asOf = asOfLine(report);
  const pendingNote =
    report.status === "published"
      ? ""
      : `<p class="cm-fine">Monthly Redfin and Zillow figures are not wired on this page yet. The labels below are placeholders for the later market-report drop. They are not live statistics.</p>`;

  return `<section class="cm-section" id="monthly-market-report" data-section="Market report" data-market-report="${esc(report.status)}"><div class="cm-wrap"><div class="cm-kicker">Monthly market report</div><h2>${esc(report.city)} monthly market report</h2><p class="cm-h2-answer">${esc(report.city)} monthly figures will list median price, days on market, inventory, year-over-year change, and price cuts from public Redfin and Zillow data.</p><p class="cm-market-asof">${esc(asOf)}</p>${pendingNote}<div class="cm-market-metrics">${metricCard("Median sale price", report.metrics.medianPrice, `The median sale price for ${report.city} will be published here after the monthly Redfin and Zillow drop.`)}${metricCard("Days on market", report.metrics.daysOnMarket, `Days on market for ${report.city} will be published here after the monthly Redfin and Zillow drop.`)}${metricCard("Inventory", report.metrics.inventory, `For-sale inventory for ${report.city} will be published here after the monthly Redfin and Zillow drop.`)}${metricCard("Year-over-year change", report.metrics.yoy, `The year-over-year change for ${report.city} will be published here after the monthly Redfin and Zillow drop.`)}${metricCard("Price cuts", report.metrics.priceCuts, `The share of ${report.city} listings with a price cut will be published here after the monthly Redfin and Zillow drop.`)}</div><p class="cm-fine">Sources: <a href="${REDFIN_DATA_CENTER}">Redfin Data Center</a> and <a href="${ZILLOW_RESEARCH}">Zillow Research</a>.</p></div></section>`;
}
