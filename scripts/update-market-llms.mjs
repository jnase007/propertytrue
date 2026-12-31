#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const DATA = join(ROOT, "market-data");
const llmsPath = join(ROOT, "llms.txt");

const cities = readdirSync(DATA)
  .filter((name) => name.endsWith("-data.json"))
  .map((name) => JSON.parse(readFileSync(join(DATA, name), "utf8")))
  .sort((a, b) => a.city.localeCompare(b.city));

const month = cities[0]?.report_month || "";
const lines = [
  "## Market reports",
  "",
  `Monthly housing-market reports for ${cities.length} Orange County markets. Figures come from Zillow Research, with FHFA HPI and Census ACS context where those series are published. Each number is labeled. Missing metrics are omitted.`,
  "",
  ...cities.map((city) => {
    const zhvi = city.current?.zhvi?.value;
    const label = zhvi == null ? "monthly report" : `typical home value $${Math.round(zhvi).toLocaleString("en-US")}`;
    return `- [${city.city} housing market report](${city.site.url}#monthly-market-report): ${label}, ${month}.`;
  }),
  "",
];

let text = readFileSync(llmsPath, "utf8");
if (text.includes("## Market reports")) {
  text = text.replace(/## Market reports[\s\S]*?(?=\n## )/, `${lines.join("\n")}\n`);
} else {
  text = text.replace("## Brand", `${lines.join("\n")}\n## Brand`);
}
writeFileSync(llmsPath, text);
console.log(`Updated llms.txt with ${cities.length} market report links.`);
