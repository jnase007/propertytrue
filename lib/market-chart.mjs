/**
 * Labeled market-report charts. Values come from the monthly Zillow JSON.
 */

const COLORS = ["#1a4fbf", "#04183b", "#0f6a4a"];

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shortMonth(value) {
  if (!value) return "";
  const [year, month] = value.slice(0, 7).split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  const label = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  return month === "01" || month === "12" ? `${label} ${year.slice(2)}` : label;
}

function longMonth(value) {
  if (!value) return "";
  const [year, month] = value.slice(0, 7).split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return date.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function formatChartValue(value, kind) {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  if (kind === "money") return `$${Math.round(number).toLocaleString("en-US")}`;
  if (kind === "rent") return `$${Math.round(number).toLocaleString("en-US")} per month`;
  if (kind === "count") return `${Math.round(number).toLocaleString("en-US")} listings`;
  if (kind === "pct") return `${number.toFixed(1)}%`;
  if (kind === "days") return `${number.toFixed(1).replace(/\.0$/, "")} days`;
  if (kind === "pct-change") return `${number > 0 ? "+" : number < 0 ? "−" : ""}${Math.abs(number).toFixed(1)}%`;
  return String(number);
}

function axisTick(value, kind, step) {
  const number = Number(value);
  if (kind === "money" || kind === "rent") {
    const abs = Math.abs(number);
    if (abs >= 1_000_000) {
      const decimals = step && step < 100_000 ? 2 : 1;
      return `$${(number / 1_000_000).toFixed(decimals)}M`;
    }
    if (abs >= 10_000) {
      if (step && step < 1000) return `$${Math.round(number).toLocaleString("en-US")}`;
      return `$${Math.round(number / 1000)}k`;
    }
    return `$${Math.round(number).toLocaleString("en-US")}`;
  }
  if (kind === "pct" || kind === "pct-change") {
    const decimals = step && step < 1 ? 1 : 0;
    return `${number.toFixed(decimals)}%`;
  }
  if (kind === "days") {
    const decimals = step && step < 1 ? 1 : 0;
    return number.toFixed(decimals).replace(/\.0$/, "");
  }
  if (Math.abs(number) >= 1000) return `${Math.round(number / 100) / 10}k`.replace(".0k", "k");
  return String(Math.round(number));
}

function niceTicks(min, max, count = 4) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) {
    const pad = Math.abs(min) * 0.05 || 1;
    min -= pad;
    max += pad;
  }
  const span = max - min;
  const raw = span / Math.max(count - 1, 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = Math.ceil(raw / power) * power;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks = [];
  for (let value = start; value <= end + step / 2; value += step) ticks.push(value);
  return ticks;
}

function usablePoints(history) {
  return (history || [])
    .filter((row) => row && row.month && row.value !== null && row.value !== undefined && Number.isFinite(Number(row.value)))
    .map((row) => ({ month: row.month, value: Number(row.value) }));
}

function changeText(points) {
  if (points.length < 2) return "";
  const first = points[0];
  const last = points[points.length - 1];
  if (!first.value) return "";
  const pct = ((last.value - first.value) / Math.abs(first.value)) * 100;
  const direction = Math.abs(pct) < 0.05 ? "unchanged" : `${pct > 0 ? "up" : "down"} ${Math.abs(pct).toFixed(1)}%`;
  return `12-month change from ${longMonth(first.month)} to ${longMonth(last.month)}: ${direction}.`;
}

function seriesFromHistory(name, history, color) {
  const points = usablePoints(history);
  if (points.length < 2) return null;
  return { name, color, points };
}

export function historyChart(history, options) {
  const series = seriesFromHistory(options.seriesName || options.title, history, COLORS[0]);
  if (!series) return "";
  return renderChart({
    title: options.title,
    kind: options.kind,
    yLabel: options.yLabel,
    series: [series],
    source: options.source || 'Data Provided by <a href="https://www.zillow.com/research/data/">Zillow Group</a>.',
  });
}

export function comparisonChart(areas, metricKey, options) {
  const series = [];
  (areas || []).forEach((area, index) => {
    const item = seriesFromHistory(area.name, area.metrics?.[metricKey]?.history, COLORS[index % COLORS.length]);
    if (item) series.push(item);
  });
  if (series.length < 2) return "";
  const metricLabel = options.metricLabel || options.yLabel;
  const title = `${series.map((item) => item.name).join(" vs. ")} ${metricLabel}, last 12 months`;
  return renderChart({
    title,
    kind: options.kind,
    yLabel: options.yLabel,
    series,
    source: options.source || 'Data Provided by <a href="https://www.zillow.com/research/data/">Zillow Group</a>.',
  });
}

function xPercent(index, count) {
  if (count <= 1) return 50;
  return 4 + (index * 92) / (count - 1);
}

function yPercent(value, min, span) {
  return 6 + (1 - (value - min) / span) * 88;
}

function renderChart({ title, kind, yLabel, series, source }) {
  const months = [];
  for (const item of series) {
    for (const point of item.points) {
      if (!months.includes(point.month)) months.push(point.month);
    }
  }
  months.sort();
  const values = series.flatMap((item) => item.points.map((point) => point.value));
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const headroom = (dataMax - dataMin) * 0.08 || Math.abs(dataMax) * 0.04 || 1;
  const ticks = niceTicks(dataMin - headroom, dataMax + headroom);
  const tickStep = ticks.length > 1 ? ticks[1] - ticks[0] : 1;
  const min = ticks[0];
  const max = ticks[ticks.length - 1];
  const span = max - min || 1;

  const grid = ticks
    .map((tick) => {
      const y = yPercent(tick, min, span) * 4;
      return `<line x1="40" y1="${y.toFixed(1)}" x2="960" y2="${y.toFixed(1)}" stroke="rgba(4,24,59,0.16)" vector-effect="non-scaling-stroke" />`;
    })
    .join("");

  const yTicks = ticks
    .map((tick) => {
      const top = yPercent(tick, min, span);
      return `<span class="cm-chart-y-tick" style="top:${top.toFixed(2)}%">${esc(axisTick(tick, kind, tickStep))}</span>`;
    })
    .join("");

  const xLabels = months
    .map((month, index) => {
      const left = xPercent(index, months.length);
      const edge = index === 0 ? " is-first" : index === months.length - 1 ? " is-last" : "";
      const compactHide =
        index !== 0 && index !== months.length - 1 && (index % 3 !== 0 || months.length - 1 - index < 2)
          ? " cm-chart-month-alt"
          : "";
      return `<span class="cm-chart-x-tick${edge}${compactHide}" style="left:${left.toFixed(2)}%">${esc(shortMonth(month))}</span>`;
    })
    .join("");

  const latest = series[0].points[series[0].points.length - 1];
  const callout = `<p class="cm-chart-callout"><strong>${esc(longMonth(latest.month))} ${esc(series[0].name)}:</strong> ${esc(formatChartValue(latest.value, kind))}. ${esc(changeText(series[0].points))}</p>`;
  const legend =
    series.length > 1
      ? `<ul class="cm-chart-legend">${series
          .map((item) => {
            const last = item.points[item.points.length - 1];
            return `<li><span class="cm-chart-swatch" style="background:${item.color}"></span>${esc(item.name)}: ${esc(formatChartValue(last.value, kind))} (${esc(longMonth(last.month))})</li>`;
          })
          .join("")}</ul>`
      : `<p class="cm-chart-legend-single"><span class="cm-chart-swatch" style="background:${series[0].color}"></span>${esc(series[0].name)}</p>`;

  const rows = months.map((month) => {
    const cells = [esc(longMonth(month))];
    for (const item of series) {
      const point = item.points.find((entry) => entry.month === month);
      cells.push(point ? esc(formatChartValue(point.value, kind)) : "");
    }
    return `<tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`;
  });
  const table = `<details class="cm-chart-values"><summary>Show the labeled monthly values</summary><div class="cm-table-wrap"><table><thead><tr><th>Month</th>${series
    .map((item) => `<th>${esc(item.name)}</th>`)
    .join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div></details>`;

  const plot = `<svg viewBox="0 0 1000 400" preserveAspectRatio="none" role="img" aria-label="${esc(title)}">${grid}<line x1="40" y1="24" x2="40" y2="376" stroke="#04183b" vector-effect="non-scaling-stroke" /><line x1="40" y1="376" x2="960" y2="376" stroke="#04183b" vector-effect="non-scaling-stroke" />${series
    .map((item) => {
      const coords = item.points
        .map((point) => {
          const x = xPercent(months.indexOf(point.month), months.length) * 10;
          const y = yPercent(point.value, min, span) * 4;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");
      return `<polyline fill="none" stroke="${item.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" points="${coords}" />`;
    })
    .join("")}</svg>${series
    .flatMap((item) =>
      item.points.map((point) => {
        const label = `${item.name}, ${longMonth(point.month)}: ${formatChartValue(point.value, kind)}`;
        const left = xPercent(months.indexOf(point.month), months.length);
        const top = yPercent(point.value, min, span);
        return `<button type="button" class="cm-chart-point" style="left:${left.toFixed(2)}%;top:${top.toFixed(2)}%;border-color:${item.color}" aria-label="${esc(label)}" data-tip="${esc(label)}"></button>`;
      }),
    )
    .join("")}`;

  return `<figure class="cm-market-chart" data-chart-kind="${esc(kind)}"><figcaption class="cm-chart-title">${esc(title)}</figcaption>${callout}${legend}<div class="cm-chart-frame"><div class="cm-chart-y"><span class="cm-chart-y-title">${esc(yLabel)}</span><div class="cm-chart-y-ticks" aria-hidden="true">${yTicks}</div></div><div class="cm-chart-main"><div class="cm-chart-plot">${plot}</div><div class="cm-chart-x" aria-hidden="true">${xLabels}<span class="cm-chart-x-title">Month</span></div></div><div class="cm-chart-tooltip" hidden></div></div><p class="cm-chart-source">${source}</p>${table}</figure>`;
}

export function metricCharts(metrics, placeName) {
  const specs = [
    ["zhvi", "Typical home value (ZHVI)", "money", "Typical home value"],
    ["sfr", "Single-family typical home value (ZHVI)", "money", "Single-family value"],
    ["condo", "Condo typical home value (ZHVI)", "money", "Condo value"],
    ["mlp", "Median list price", "money", "Median list price"],
    ["sale_price", "Median sale price", "money", "Median sale price"],
    ["zori", "Typical monthly rent (ZORI)", "rent", "Typical monthly rent"],
    ["inventory", "For-sale inventory", "count", "For-sale listings"],
    ["new_listings", "New listings", "count", "New listings"],
    ["pending", "Newly pending listings", "count", "Newly pending listings"],
    ["days_pending", "Average days to pending", "days", "Days to pending"],
    ["price_cuts", "Share of listings with a price cut", "pct", "Share of listings"],
    ["sale_to_list", "Median sale-to-list ratio", "pct", "Sale-to-list ratio"],
  ];
  return specs
    .map(([key, label, kind, yLabel]) =>
      historyChart(metrics?.[key]?.history, {
        title: `${placeName} ${label}, last 12 months`,
        seriesName: label,
        kind,
        yLabel,
      }),
    )
    .filter(Boolean)
    .join("");
}
