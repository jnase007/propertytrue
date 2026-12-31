/**
 * Community Score, 12-month outlook, hero figures, and the short market brief.
 * Every figure comes from the monthly market JSON or community-inputs.json.
 */

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function monthLabel(value) {
  if (!value) return "";
  const [year, month] = value.slice(0, 7).split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return date.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function money(value) {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

function signed(value) {
  const rounded = Math.round(value * 10) / 10;
  const text = `${Math.abs(rounded).toFixed(1)}%`;
  if (rounded > 0) return `+${text}`;
  if (rounded < 0) return `−${text}`;
  return "0.0%";
}

function metric(metrics, key) {
  const item = metrics?.[key];
  if (!item || item.value === null || item.value === undefined || item.value === "") return null;
  return item;
}

function historyValues(item) {
  return (item?.history || [])
    .filter((row) => row && row.value !== null && row.value !== undefined && Number.isFinite(Number(row.value)))
    .map((row) => Number(row.value));
}

function pickMetric(local, city, key) {
  const own = metric(local, key);
  if (own) return { metric: own, fallback: false };
  const parent = metric(city, key);
  if (parent) return { metric: parent, fallback: true };
  return null;
}

function marketComponent(localMetrics, cityMetrics, neighborhood) {
  const parts = [];
  const notes = [];
  const zhvi = pickMetric(localMetrics, cityMetrics, "zhvi");
  if (zhvi?.metric.yoy_percent !== null && zhvi?.metric.yoy_percent !== undefined) {
    parts.push({
      label: "Typical home value, 12-month change",
      value: signed(zhvi.metric.yoy_percent),
      score: Math.round(clamp(50 + Number(zhvi.metric.yoy_percent) * 5, 0, 100)),
    });
    if (zhvi.fallback && neighborhood) notes.push("Typical home value change uses the city figure.");
  }
  const inventory = pickMetric(localMetrics, cityMetrics, "inventory");
  if (inventory?.metric.yoy_percent !== null && inventory?.metric.yoy_percent !== undefined) {
    parts.push({
      label: "For-sale inventory, 12-month change",
      value: signed(inventory.metric.yoy_percent),
      score: Math.round(clamp(50 - Number(inventory.metric.yoy_percent) * 1.5, 0, 100)),
    });
    if (inventory.fallback && neighborhood) notes.push("Inventory change uses the city figure.");
  }
  const days = pickMetric(localMetrics, cityMetrics, "days_pending");
  if (days) {
    parts.push({
      label: "Average days to pending",
      value: `${Number(days.metric.value).toFixed(1).replace(/\.0$/, "")} days`,
      score: Math.round(clamp(((70 - Number(days.metric.value)) / 50) * 100, 0, 100)),
    });
    if (days.fallback && neighborhood) notes.push("Days to pending uses the city figure.");
  }
  const cuts = pickMetric(localMetrics, cityMetrics, "price_cuts");
  if (cuts) {
    parts.push({
      label: "Share of listings with a price cut",
      value: `${Number(cuts.metric.value).toFixed(1)}%`,
      score: Math.round(clamp(((45 - Number(cuts.metric.value)) / 35) * 100, 0, 100)),
    });
    if (cuts.fallback && neighborhood) notes.push("Price-cut share uses the city figure.");
  }
  const rent = pickMetric(localMetrics, cityMetrics, "zori");
  if (rent?.metric.yoy_percent !== null && rent?.metric.yoy_percent !== undefined) {
    parts.push({
      label: "Typical monthly rent, 12-month change",
      value: signed(rent.metric.yoy_percent),
      score: Math.round(clamp(50 + Number(rent.metric.yoy_percent) * 5, 0, 100)),
    });
    if (rent.fallback && neighborhood) notes.push("Rent change uses the city figure.");
  }
  if (!parts.length) return null;
  const score = Math.round(parts.reduce((sum, part) => sum + part.score, 0) / parts.length);
  return { score, parts, notes };
}

function affordabilityComponent(inputs, placeName, zipCodes, cityName, neighborhood) {
  const areas = inputs?.census?.areas || {};
  const zipRows = (zipCodes || [])
    .map((zip) => ({ zip, area: areas[`ZIP ${zip}`] }))
    .filter((row) => row.area?.median_household_income && row.area?.median_gross_rent);
  let income;
  let rent;
  let basis;
  let fallback = false;
  if (neighborhood && zipRows.length) {
    income = zipRows.reduce((sum, row) => sum + row.area.median_household_income, 0) / zipRows.length;
    rent = zipRows.reduce((sum, row) => sum + row.area.median_gross_rent, 0) / zipRows.length;
    basis = `ZIP code${zipRows.length > 1 ? "s" : ""} ${zipRows.map((row) => row.zip).join(", ")}`;
  } else if (areas[cityName]?.median_household_income && areas[cityName]?.median_gross_rent) {
    income = areas[cityName].median_household_income;
    rent = areas[cityName].median_gross_rent;
    basis = cityName;
    fallback = Boolean(neighborhood);
  } else {
    return null;
  }
  const ratio = (rent * 12) / income;
  const score = Math.round(clamp(((0.5 - ratio) / 0.3) * 100, 0, 100));
  return {
    score,
    income,
    rent,
    ratio,
    basis,
    period: inputs.census.period,
    note: fallback ? `Affordability uses the ${cityName} Census figures because ZIP figures were not available for ${placeName}.` : "",
  };
}

function schoolsComponent(inputs, cityName, neighborhood) {
  const city = inputs?.schools?.cities?.[cityName];
  if (!city) return null;
  return {
    score: Math.round(city.score),
    ela: city.ela_met_and_above,
    math: city.math_met_and_above,
    districts: city.districts,
    year: city.year,
    note: neighborhood ? `Schools use the ${cityName} district result. A separate neighborhood CAASPP rate is not used.` : "",
  };
}

function outlookFor(inputs, zipCodes, metrics, cityMetrics) {
  const zhvf = inputs?.zhvf?.zips || {};
  const published = (zipCodes || [])
    .map((zip) => ({ zip, row: zhvf[zip] }))
    .filter((item) => item.row && Number.isFinite(item.row.forecast_percent));
  if (published.length) {
    const values = published.map((item) => item.row.forecast_percent);
    const low = Math.min(...values);
    const high = Math.max(...values);
    const base = published[0].row.base_date;
    return {
      low,
      high,
      method: "zhvf-zip",
      label:
        published.length === 1
          ? `Source: Zillow Home Value Forecast, ZIP ${published[0].zip}, ${monthLabel(base)}`
          : `Source: Zillow Home Value Forecast, ZIP codes ${published.map((item) => item.zip).join(", ")}, ${monthLabel(base)}. The range is the lowest and highest published ZIP forecast.`,
      date: base,
    };
  }
  const metro = inputs?.zhvf?.metro;
  if (metro && Number.isFinite(metro.forecast_percent)) {
    return {
      low: metro.forecast_percent,
      high: metro.forecast_percent,
      method: "zhvf-metro",
      label: `Source: Zillow Home Value Forecast, ${metro.name} metro, ${monthLabel(metro.base_date)}`,
      date: metro.base_date,
    };
  }
  const series = metric(metrics, "zhvi") || metric(cityMetrics, "zhvi");
  const values = historyValues(series);
  if (values.length < 4 || !values[0]) return null;
  const yoy = series.yoy_percent;
  const recent = values[values.length - 1] / values[values.length - 4] - 1;
  const annualized = (1 + recent) ** 4 - 1;
  const midpoint = ((Number.isFinite(yoy) ? yoy / 100 : annualized) + annualized) / 2;
  const changes = [];
  for (let i = 1; i < values.length; i += 1) {
    if (values[i - 1]) changes.push(values[i] / values[i - 1] - 1);
  }
  const mean = changes.reduce((sum, value) => sum + value, 0) / changes.length;
  const variance = changes.reduce((sum, value) => sum + (value - mean) ** 2, 0) / changes.length;
  const spread = Math.max(0.01, Math.sqrt(variance) * Math.sqrt(12));
  return {
    low: (midpoint - spread) * 100,
    high: (midpoint + spread) * 100,
    method: "propertytrue",
    label: `PropertyTrue estimate based on the published typical home value series through ${monthLabel(series.as_of)}: half the 12-month change and half the latest three-month change, annualized. The range is that midpoint plus or minus the recent monthly variation.`,
    date: series.as_of,
  };
}

function outlookText(outlook) {
  if (!outlook) return "";
  if (Math.abs(outlook.high - outlook.low) < 0.05) return signed(outlook.low);
  return `${signed(outlook.low)} to ${signed(outlook.high)}`;
}

function scoreLabel(score) {
  if (score >= 70) return "Strong";
  if (score >= 45) return "Balanced";
  return "Soft";
}

export function buildCommunityModel({ placeName, cityName, neighborhood, metrics, cityMetrics, zipCodes, zipFallback, inputs }) {
  const schools = schoolsComponent(inputs, cityName, neighborhood);
  const affordability = affordabilityComponent(inputs, placeName, zipCodes, cityName, neighborhood);
  const market = marketComponent(metrics, cityMetrics, neighborhood);
  const components = [];
  if (schools) {
    components.push({
      key: "schools",
      label: "Schools",
      score: schools.score,
      detail: `${schools.districts.join(" and ")}: ${schools.ela.toFixed(1)}% of students met or exceeded the English standard and ${schools.math.toFixed(1)}% met or exceeded the math standard on the ${schools.year} CAASPP tests.`,
      note: schools.note,
    });
  }
  if (affordability) {
    components.push({
      key: "affordability",
      label: "Affordability",
      score: affordability.score,
      detail: `${affordability.basis}, Census ACS ${affordability.period}: median household income ${money(affordability.income)}, median gross rent ${money(affordability.rent)} per month. Annual rent is ${(affordability.ratio * 100).toFixed(1)}% of median household income.`,
      note: affordability.note,
    });
  }
  if (market) {
    components.push({
      key: "market",
      label: "Market strength",
      score: market.score,
      detail: market.parts.map((part) => `${part.label}: ${part.value}`).join(". ") + ".",
      note: market.notes.join(" "),
    });
  }
  const score = components.length ? Math.round(components.reduce((sum, item) => sum + item.score, 0) / components.length) : null;
  const zhvi = pickMetric(metrics, cityMetrics, "zhvi");
  const outlook = outlookFor(inputs, zipCodes, metrics, cityMetrics);
  if (outlook && zipFallback && outlook.method === "zhvf-zip") {
    outlook.label += ` These ZIP forecasts are the ${cityName} ZIP codes, used because ${placeName} does not have its own ZIP list.`;
  }
  return {
    placeName,
    cityName,
    neighborhood,
    score,
    label: score === null ? "" : scoreLabel(score),
    components,
    outlook,
    outlookText: outlookText(outlook),
    zhvi: zhvi?.metric || null,
    zhviFallback: Boolean(zhvi?.fallback && neighborhood),
  };
}

export function heroFiguresHtml(model, plain) {
  const items = [];
  if (model.score !== null) {
    items.push(`<p><span>Community Score</span><strong>${model.score}/100</strong><em>${esc(model.label)}</em></p>`);
  }
  if (model.outlookText) {
    items.push(`<p><span>12-mo value outlook</span><strong>${esc(model.outlookText)}</strong></p>`);
  }
  if (model.zhvi) {
    items.push(`<p><span>Typical home value (ZHVI)</span><strong>${esc(money(model.zhvi.value))}</strong></p>`);
    if (model.zhvi.yoy_percent !== null && model.zhvi.yoy_percent !== undefined) {
      items.push(`<p><span>12-month value change</span><strong>${esc(signed(model.zhvi.yoy_percent))}</strong></p>`);
    }
  }
  if (!items.length) return "";
  return `<div class="cm-hero-figures${plain ? " cm-hero-figures-plain" : ""}" id="community-score">${items.join("")}</div>`;
}

export function briefHtml(model) {
  const sentences = [];
  if (model.zhvi) {
    const change =
      model.zhvi.yoy_percent === null || model.zhvi.yoy_percent === undefined
        ? ""
        : `, ${model.zhvi.yoy_percent > 0 ? "up" : model.zhvi.yoy_percent < 0 ? "down" : "unchanged"} ${Math.abs(model.zhvi.yoy_percent).toFixed(1)}% from a year earlier`;
    const basis = model.zhviFallback ? ` The typical home value shown is the ${esc(model.cityName)} figure, because Zillow does not publish a separate series for ${esc(model.placeName)}.` : "";
    sentences.push(`The typical home value in ${esc(model.placeName)} was ${esc(money(model.zhvi.value))} as of ${esc(monthLabel(model.zhvi.as_of))}${change}.${basis}`);
  }
  if (model.score !== null || model.outlookText) {
    const scoreBit = model.score !== null ? `The Community Score is ${model.score}/100, ${esc(model.label)}` : "";
    const outlookBit = model.outlookText ? `the 12-month value outlook is ${esc(model.outlookText)}` : "";
    const joined = [scoreBit, outlookBit].filter(Boolean).join(", and ");
    sentences.push(`${joined}.`);
  }
  sentences.push(`The score breakdown, outlook source, and full market figures are further down this page.`);
  return `<section class="cm-market-brief" id="market-brief"><div class="cm-wrap"><p>${sentences.join(" ")}</p></div></section>`;
}

export function breakdownHtml(model) {
  if (model.score === null && !model.outlook) return "";
  const rows = model.components
    .map(
      (item) =>
        `<article class="cm-score-part"><h3>${esc(item.label)}: ${item.score}/100</h3><p>${esc(item.detail)}</p>${
          item.note ? `<p class="cm-fine">${esc(item.note)}</p>` : ""
        }</article>`,
    )
    .join("");
  const outlook = model.outlook
    ? `<p><strong>12-mo value outlook ${esc(model.outlookText)}.</strong> ${esc(model.outlook.label)}. This outlook is not a guarantee.</p>`
    : "";
  return `<div class="cm-score-block" id="community-score-details"><h2>${esc(model.placeName)} Community Score</h2><p class="cm-h2-answer">The Community Score is the average of the labeled components below. Each component is scored from 0 to 100.</p>${
    model.score !== null ? `<p class="cm-score-total"><span>Community Score</span> <strong>${model.score}/100</strong> <em>${esc(model.label)}</em></p>` : ""
  }<div class="cm-score-parts">${rows}</div>${outlook}<p class="cm-fine">How we score: schools use the share of students meeting or exceeding the CAASPP standard. Affordability uses Census rent compared with median household income. Market strength averages the available Zillow value, inventory, days-to-pending, price-cut, and rent figures. <a href="/how-we-score.html">Read the scoring method</a>.</p></div>`;
}

export function communityJsonLd(model, url) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${url}#community-score`,
    name: `${model.placeName} Community Score and 12-month value outlook`,
    description: [
      model.score !== null ? `Community Score ${model.score}/100, ${model.label}.` : "",
      model.outlookText ? `12-month value outlook ${model.outlookText}.` : "",
      model.outlook?.label || "",
      "The outlook is not a guarantee.",
    ]
      .filter(Boolean)
      .join(" "),
    url,
    creator: { "@type": "Organization", name: "PropertyTrue", url: "https://propertytrue.com/" },
    variableMeasured: [
      model.score !== null ? { "@type": "PropertyValue", name: "Community Score", value: model.score, minValue: 0, maxValue: 100, unitText: "score out of 100" } : null,
      model.outlook
        ? {
            "@type": "PropertyValue",
            name: "12-month value outlook",
            minValue: Math.round(model.outlook.low * 10) / 10,
            maxValue: Math.round(model.outlook.high * 10) / 10,
            unitText: "percent",
          }
        : null,
    ].filter(Boolean),
  };
}
