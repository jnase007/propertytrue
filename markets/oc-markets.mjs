export const FEATURED_MARKETS = [
  { name: "Costa Mesa", href: "/costamesa" },
  { name: "Irvine", href: "/irvine" },
  { name: "Newport Beach", href: "/newportbeach" },
  { name: "Huntington Beach", href: "/huntingtonbeach" },
  { name: "Laguna Beach", href: "/lagunabeach" },
  { name: "Corona del Mar", href: "/coronadelmar" },
  { name: "Tustin", href: "/tustin" },
  { name: "Mission Viejo", href: "/missionviejo" },
];

export const MARKET_REGIONS = [
  {
    name: "Coast",
    cities: [
      { name: "Seal Beach", href: "/sealbeach", median: 448425, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Huntington Beach", href: "/huntingtonbeach", median: 1371505, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Costa Mesa", href: "/costamesa", median: 1498913, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Newport Beach", href: "/newportbeach", median: 3944638, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Corona del Mar", href: "/coronadelmar", median: 4122877, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Laguna Beach", href: "/lagunabeach", median: 3345073, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Dana Point", href: "/danapoint", median: 2068499, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "San Clemente", href: "/sanclemente", median: 1973568, note: "Redfin median sale price, all home types, three months ending November 2026." },
    ],
  },
  {
    name: "South County",
    cities: [
      { name: "Laguna Niguel", href: "/lagunaniguel", median: 1423967, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Laguna Hills", href: "/lagunahills", median: 1264083, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Aliso Viejo", href: "/alisoviejo", median: 959304, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Lake Forest", href: "/lakeforest", median: 1134177, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Mission Viejo", href: "/missionviejo", median: 1199130, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Rancho Santa Margarita", href: "/ranchosantamargarita", median: 977291, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "San Juan Capistrano", href: "/sanjuancapistrano", median: 1578855, note: "Redfin median sale price, all home types, three months ending November 2026." },
    ],
  },
  {
    name: "Central",
    cities: [
      { name: "Irvine", href: "/irvine", median: 1448949, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Tustin", href: "/tustin", median: 1079217, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Santa Ana", href: "/santaana", median: 856379, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Orange", href: "/orange", median: 1074221, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Fountain Valley", href: "/fountainvalley", median: 1408978, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Garden Grove", href: "/gardengrove", median: 1009268, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Westminster", href: "/westminster", median: 1111694, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Villa Park", href: "/villapark", median: 2772339, note: "Redfin median sale price, all home types, three months ending November 2026." },
    ],
  },
  {
    name: "North County",
    cities: [
      { name: "Anaheim", href: "/anaheim", median: 928327, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Fullerton", href: "/fullerton", median: 1119188, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Brea", href: "/brea", median: 1144170, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Placentia", href: "/placentia", median: 1104199, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Yorba Linda", href: "/yorbalinda", median: 1548876, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "La Habra", href: "/lahabra", median: 844387, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Buena Park", href: "/buenapark", median: 919333, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Cypress", href: "/cypress", median: 949311, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Stanton", href: "/stanton", median: 681006, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "La Palma", href: "/lapalma", median: 1264583, note: "Redfin median sale price, all home types, three months ending November 2026." },
      { name: "Los Alamitos", href: "/losalamitos", median: 1299058, note: "Redfin median sale price, all home types, three months ending November 2026." },
    ],
  },
];

export const PUBLISHED_MARKET_COUNT = MARKET_REGIONS.reduce((sum, region) => sum + region.cities.length, 0);
