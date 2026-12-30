const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const DISCLAIMER =
  "Automated estimate, not an appraisal or broker price opinion. A local expert can give a full market analysis.";

const MARKETS = {
  eastside: {
    name: "Eastside Costa Mesa",
    ppsf: 1282,
    note: "Eastside median list price about $2,350,000 and about $1,282 per sq ft, late 2026, approx.",
  },
  "mesa-verde": {
    name: "Mesa Verde",
    ppsf: 951,
    note: "Mesa Verde median list price about $1,999,900 and about $951 per sq ft, late 2026, approx.",
  },
  westside: {
    name: "Westside Costa Mesa",
    ppsf: 762,
    note: "Westside median list price about $1,339,000 and about $762 per sq ft, late 2026, approx.",
  },
  "south-coast-metro": {
    name: "South Coast Metro",
    ppsf: 705,
    note: "North Costa Mesa research lists about $705 per sq ft, late 2026, approx. South Coast median list price is about $886,000 and North Costa Mesa about $1,695,000, both approximate.",
  },
  sobeca: {
    name: "SoBeCa",
    ppsf: 691,
    note: "SoBeCa median list price about $814,500 and about $691 per sq ft, late 2026, approx.",
  },
  "college-park": {
    name: "College Park",
    ppsf: 722,
    note: "Central / College Park research lists about $707 to $736 per sq ft, late 2026, approx. This model uses $722 per sq ft, the midpoint of that labeled range.",
  },
  "mesa-del-mar": {
    name: "Mesa del Mar",
    ppsf: 881,
    note: "Mesa del Mar median list price about $1,600,000 and about $881 per sq ft, late 2026, approx.",
  },
  "costa-mesa": {
    name: "Costa Mesa",
    ppsf: 880,
    note: "Citywide figure uses about $880 per sq ft, a rounded blend of the labeled late-2026 neighborhood price-per-square-foot figures. It is not a live MLS median.",
  },
  irvine: {
    name: "Irvine",
    city: "Irvine",
    ppsf: 755,
    note: "Irvine median sale price $1,448,949 and $755 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  woodbridge: {
    name: "Woodbridge",
    city: "Irvine",
    ppsf: 759,
    note: "Woodbridge median sale price $1,149,396 and $759 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  northwood: {
    name: "Northwood",
    city: "Irvine",
    ppsf: 726,
    note: "Northwood median sale price $1,429,249 and $726 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "turtle-rock": {
    name: "Turtle Rock",
    city: "Irvine",
    ppsf: 1064,
    note: "Turtle Rock median sale price $2,248,819 and $1,064 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "university-park": {
    name: "University Park",
    city: "Irvine",
    ppsf: 845,
    note: "University Park median sale price $1,399,265 and $845 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "great-park": {
    name: "Great Park",
    city: "Irvine",
    ppsf: 632,
    note: "Great Park median sale price $1,503,473 and $632 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "portola-springs": {
    name: "Portola Springs",
    city: "Irvine",
    ppsf: 743,
    note: "Portola Springs median sale price $1,434,247 and $743 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "quail-hill": {
    name: "Quail Hill",
    city: "Irvine",
    ppsf: 1060,
    note: "Quail Hill median sale price $1,469,228 and about $1,060 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  newportbeach: {
    name: "Newport Beach",
    city: "Newport Beach",
    ppsf: 1470,
    note: "Newport Beach median sale price $3,944,638 and about $1,470 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "rancho-niguel": {
    name: "Rancho Niguel",
    city: "Laguna Niguel",
    ppsf: 590,
    note: "Rancho Niguel median sale price $769,596 and $590 per sq ft, all home types, three months ending November 2026. The all-home median includes attached sales. Source: Redfin, checked Dec. 30, 2026.",
  },
  "crown-valley-highlands": {
    name: "Crown Valley Highlands",
    city: "Laguna Niguel",
    ppsf: 1050,
    note: "Crown Valley Highlands median sale price about $1,610,000 and about $1,050 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "niguel-summit": {
    name: "Niguel Summit",
    city: "Laguna Niguel",
    ppsf: 672,
    note: "Niguel Summit median sale price $1,998,950, all home types, three months ending November 2026. The fetched Redfin pages did not publish a Niguel Summit price per square foot, so the estimate uses the Laguna Niguel city figure of $672 per sq ft. Source: Redfin, checked Dec. 30, 2026.",
  },
  "kite-hill": {
    name: "Kite Hill",
    city: "Laguna Niguel",
    ppsf: 765,
    note: "Kite Hill median sale price about $2,080,000 and $765 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "ocean-ranch": {
    name: "Ocean Ranch",
    city: "Laguna Niguel",
    ppsf: 956,
    note: "Ocean Ranch median sale price about $4,850,000 and $956 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "bear-brand": {
    name: "Bear Brand",
    city: "Laguna Niguel",
    ppsf: 956,
    note: "Bear Brand at Laguna Niguel median sale price $3,863,971 and $956 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  lagunaniguel: {
    name: "Laguna Niguel",
    city: "Laguna Niguel",
    ppsf: 672,
    note: "Laguna Niguel median sale price $1,423,967 and $672 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "temple-hills": {
    name: "Temple Hills",
    city: "Laguna Beach",
    ppsf: 1550,
    note: "Temple Hills median sale price $3,198,320 and about $1,550 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "top-of-the-world": {
    name: "Top of the World",
    city: "Laguna Beach",
    ppsf: 1370,
    note: "Top of the World median sale price about $3,680,000 and about $1,370 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "south-laguna": {
    name: "South Laguna",
    city: "Laguna Beach",
    ppsf: 2390,
    note: "South Laguna Village median sale price $2,583,643 and about $2,390 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "north-laguna": {
    name: "North Laguna",
    city: "Laguna Beach",
    ppsf: 2350,
    note: "North Laguna median sale price $4,547,612 and about $2,350 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "three-arch-bay": {
    name: "Three Arch Bay",
    city: "Laguna Beach",
    ppsf: 2562,
    note: "Three Arch Bay median sale price $8,500,000 and $2,562 per sq ft, 8 home sales, CRMLS window for the 12 months through Dec. 28, 2026. Source: Realatrends, checked Dec. 30, 2026.",
  },
  "emerald-bay": {
    name: "Emerald Bay",
    city: "Laguna Beach",
    ppsf: 2703,
    note: "Emerald Bay median sale price $9,700,000 and $2,703 per sq ft, 9 closed sales, CRMLS window Jan. 1 through Dec. 5, 2026. Source: TEAMIRI, checked Dec. 30, 2026.",
  },
  lagunabeach: {
    name: "Laguna Beach",
    city: "Laguna Beach",
    ppsf: 1530,
    note: "Laguna Beach median sale price $3,345,073 and about $1,530 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "spyglass-hill": {
    name: "Spyglass Hill",
    city: "Newport Beach",
    ppsf: 2379,
    note: "Spyglass Hill median sale price $7,800,000 and $2,379 per sq ft, 9 closed sales, CRMLS window Jan. 1 through Dec. 5, 2026. Source: TEAMIRI, checked Dec. 30, 2026.",
  },
  "harbor-view": {
    name: "Harbor View Hills",
    city: "Newport Beach",
    ppsf: 2116,
    note: "Harbor View Hills median sale price $7,550,000 and $2,116 per sq ft, 3 closed sales, CRMLS window Jan. 1 through Dec. 5, 2026. Source: TEAMIRI, checked Dec. 30, 2026.",
  },
  "cameo-highlands": {
    name: "Cameo Highlands",
    city: "Newport Beach",
    ppsf: 1853,
    note: "Cameo Highlands median sale price $6,000,000, 6 sales, 12 months to Dec. 29, 2026. The neighborhood table did not publish a price per square foot, so the estimate uses the Corona del Mar ZIP 92625 figure of $1,853 per sq ft. Source: Realatrends CRMLS window and Redfin, checked Dec. 30, 2026.",
  },
  "cameo-shores": {
    name: "Cameo Shores",
    city: "Newport Beach",
    ppsf: 2665,
    note: "Cameo Shores median sale price $6,725,000 and $2,665 per sq ft, 10 single-family sales, trailing 12 months updated Dec. 29, 2026. Source: Ratowsky Group mapped CRMLS window, checked Dec. 30, 2026.",
  },
  "shore-cliffs": {
    name: "Shore Cliffs",
    city: "Newport Beach",
    ppsf: 1851,
    note: "Shorecliffs sale price $6,050,000 and $1,851 per sq ft, one closed sale, CRMLS window Jan. 1 through Dec. 5, 2026. Source: TEAMIRI, checked Dec. 30, 2026.",
  },
  "flower-streets": {
    name: "Flower Streets and Village",
    city: "Newport Beach",
    ppsf: 2240,
    note: "Corona del Mar Village median sale price $4,250,000 and $2,240 per sq ft, CRMLS window Jan. 1 through Dec. 5, 2026. The sample includes condominiums. Source: TEAMIRI, checked Dec. 30, 2026.",
  },
  coronadelmar: {
    name: "Corona del Mar",
    city: "Newport Beach",
    ppsf: 1853,
    note: "Corona del Mar ZIP 92625 median sale price $4,122,877 and $1,853 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  northwest: {
    name: "Northwest Huntington Beach",
    city: "Huntington Beach",
    ppsf: 739,
    note: "Northwest Huntington Beach median sale price is Redfin’s rounded $1.36 million, with $739 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "bolsa-chica-heil": {
    name: "Bolsa Chica-Heil",
    city: "Huntington Beach",
    ppsf: 661,
    note: "Bolsa Chica-Heil median sale price $1,229,354 and $661 per sq ft, all home types, three months ending November 2026. The November sale count is 4. Source: Redfin, checked Dec. 30, 2026.",
  },
  southeast: {
    name: "Southeast Huntington Beach",
    city: "Huntington Beach",
    ppsf: 762,
    note: "Southeast Huntington Beach median sale price $1,449,239 and $762 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  seacliff: {
    name: "Seacliff",
    city: "Huntington Beach",
    ppsf: 719,
    note: "Seacliff median sale price $1,559,181 and $719 per sq ft, all home types, three months ending November 2026. The November sale count is 7. Source: Redfin, checked Dec. 30, 2026.",
  },
  "huntington-harbour": {
    name: "Huntington Harbour",
    city: "Huntington Beach",
    ppsf: 845,
    note: "Huntington Harbour median sale price $2,378,751 and $845 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  downtown: {
    name: "Downtown Huntington Beach",
    city: "Huntington Beach",
    ppsf: 857,
    note: "Downtown Huntington Beach median sale price $2,118,887 and $857 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  huntingtonbeach: {
    name: "Huntington Beach",
    city: "Huntington Beach",
    ppsf: 735,
    note: "Huntington Beach median sale price $1,371,505 and about $735 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  missionviejo: {
    name: "Mission Viejo",
    city: "Mission Viejo",
    ppsf: 664,
    note: "Mission Viejo median sale price $1,199,130 and $664 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "mission-viejo-central": {
    name: "Mission Viejo Central",
    city: "Mission Viejo",
    ppsf: 704,
    note: "Mission Viejo Central median sale price is Redfin’s rounded $1.28M and $704 per sq ft. Source: Redfin, checked Dec. 30, 2026.",
  },
  "casta-del-sol": {
    name: "Casta del Sol",
    city: "Mission Viejo",
    ppsf: 585,
    note: "Casta del Sol median sale price $899,528 and $585 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  palmia: {
    name: "Palmia",
    city: "Mission Viejo",
    ppsf: 620,
    note: "Palmia median sale price $975,488 and $620 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "pacific-hills": {
    name: "Pacific Hills",
    city: "Mission Viejo",
    ppsf: 664,
    note: "Pacific Hills median sale price $1,772,319, all home types, three months ending November 2026. Price per square foot was not published on the checked Redfin page, so this estimate uses the city figure of $664 per sq ft. Source: Redfin, checked Dec. 30, 2026.",
  },
  deane: {
    name: "Deane",
    city: "Mission Viejo",
    ppsf: 716,
    note: "Deane median sale price is Redfin’s rounded $1.61M and $716 per sq ft. Source: Redfin, checked Dec. 30, 2026.",
  },
  danapoint: {
    name: "Dana Point",
    city: "Dana Point",
    ppsf: 965,
    note: "Dana Point median sale price $2,068,499 and $965 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "lantern-village": {
    name: "Lantern Village",
    city: "Dana Point",
    ppsf: 1070,
    note: "Lantern Village median sale price $2,248,819 and Redfin’s rounded $1.07K per sq ft, all home types, three months ending November 2026. The estimate uses $1,070 per sq ft as that rounded figure. Source: Redfin, checked Dec. 30, 2026.",
  },
  "capistrano-beach": {
    name: "Capistrano Beach",
    city: "Dana Point",
    ppsf: 757,
    note: "Capistrano Beach median sale price $1,649,134 and $757 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  sanclemente: {
    name: "San Clemente",
    city: "San Clemente",
    ppsf: 801,
    note: "San Clemente median sale price $1,973,568 and $801 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  talega: {
    name: "Talega",
    city: "San Clemente",
    ppsf: 733,
    note: "Talega median sale price $1,898,003 and $733 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "forster-ranch": {
    name: "Forster Ranch",
    city: "San Clemente",
    ppsf: 746,
    note: "Forster Ranch median sale price $1,859,274 and $746 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  lakeforest: {
    name: "Lake Forest",
    city: "Lake Forest",
    ppsf: 617,
    note: "Lake Forest median sale price $1,134,177 and $617 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "rancho-de-los-alisos": {
    name: "Rancho de los Alisos",
    city: "Lake Forest",
    ppsf: 683,
    note: "Rancho de los Alisos median sale price $899,528 and $683 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  tustin: {
    name: "Tustin",
    city: "Tustin",
    ppsf: 660,
    note: "Tustin median sale price $1,079,217 and $660 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "tustin-ranch": {
    name: "Tustin Ranch",
    city: "Tustin",
    ppsf: 755,
    note: "Tustin Ranch median sale price $1,391,269 and $755 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "tustin-legacy": {
    name: "Tustin Legacy",
    city: "Tustin",
    ppsf: 699,
    note: "Tustin Legacy median sale price $1,992,953 and $699 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  fountainvalley: {
    name: "Fountain Valley",
    city: "Fountain Valley",
    ppsf: 662,
    note: "Fountain Valley median sale price $1,408,978 and $662 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  lagunahills: {
    name: "Laguna Hills",
    city: "Laguna Hills",
    ppsf: 652,
    note: "Laguna Hills median sale price $1,264,083 and $652 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  alisoviejo: {
    name: "Aliso Viejo",
    city: "Aliso Viejo",
    ppsf: 677,
    note: "Aliso Viejo median sale price $959,304 and $677 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "laguna-audubon": {
    name: "Laguna Audubon",
    city: "Aliso Viejo",
    ppsf: 712,
    note: "Laguna Audubon median sale price $1,049,449 and $712 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  ranchosantamargarita: {
    name: "Rancho Santa Margarita",
    city: "Rancho Santa Margarita",
    ppsf: 626,
    note: "Rancho Santa Margarita median sale price $977,291 and $626 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  sanjuancapistrano: {
    name: "San Juan Capistrano",
    city: "San Juan Capistrano",
    ppsf: 754,
    note: "San Juan Capistrano median sale price $1,578,855 and $754 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  orange: {
    name: "Orange",
    city: "Orange",
    ppsf: 609,
    note: "Orange median sale price $1,074,221 and $609 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "old-towne": {
    name: "Old Towne",
    city: "Orange",
    ppsf: 707,
    note: "Old Towne median sale price $872,042 and $707 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "orange-park-acres": {
    name: "Orange Park Acres",
    city: "Orange",
    ppsf: 661,
    note: "Orange Park Acres median sale price $1,348,292 and $661 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  anaheim: {
    name: "Anaheim",
    city: "Anaheim",
    ppsf: 547,
    note: "Anaheim median sale price $928,327 and $547 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "anaheim-hills": {
    name: "Anaheim Hills",
    city: "Anaheim",
    ppsf: 572,
    note: "Anaheim Hills median sale price $1,091,927 and $572 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "the-colony": {
    name: "The Colony",
    city: "Anaheim",
    ppsf: 541,
    note: "The Colony median sale price $796,082 and $541 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  yorbalinda: {
    name: "Yorba Linda",
    city: "Yorba Linda",
    ppsf: 583,
    note: "Yorba Linda median sale price $1,548,876 and $583 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "east-lake-village": {
    name: "East Lake Village",
    city: "Yorba Linda",
    ppsf: 526,
    note: "East Lake Village median sale price $2,018,940 and $526 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "travis-ranch": {
    name: "Travis Ranch",
    city: "Yorba Linda",
    ppsf: 628,
    note: "Travis Ranch median sale price $1,414,507 and $628 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "vista-del-verde": {
    name: "Vista del Verde",
    city: "Yorba Linda",
    ppsf: 486,
    note: "Vista del Verde median sale price $1,624,147 and $486 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "bryant-ranch": {
    name: "Bryant Ranch",
    city: "Yorba Linda",
    ppsf: 501,
    note: "Bryant Ranch median sale price $1,779,316 and $501 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  villapark: {
    name: "Villa Park",
    city: "Villa Park",
    ppsf: 656,
    note: "Villa Park median sale price $2,772,339 and $656 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  sealbeach: {
    name: "Seal Beach",
    city: "Seal Beach",
    ppsf: 450,
    note: "Seal Beach median sale price $448,425 and $450 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "leisure-world": {
    name: "Leisure World",
    city: "Seal Beach",
    ppsf: 445,
    note: "Leisure World median sale price $379,801 and $445 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "college-park-east": {
    name: "College Park East",
    city: "Seal Beach",
    ppsf: 616,
    note: "College Park East median sale price $1,437,745 and $616 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  losalamitos: {
    name: "Los Alamitos",
    city: "Los Alamitos",
    ppsf: 640,
    note: "Los Alamitos median sale price $1,299,058 and $640 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  cypress: {
    name: "Cypress",
    city: "Cypress",
    ppsf: 647,
    note: "Cypress median sale price $949,311 and $647 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  buenapark: {
    name: "Buena Park",
    city: "Buena Park",
    ppsf: 611,
    note: "Buena Park median sale price $919,333 and $611 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  fullerton: {
    name: "Fullerton",
    city: "Fullerton",
    ppsf: 601,
    note: "Fullerton median sale price $1,119,188 and $601 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "amerige-heights": {
    name: "Amerige Heights",
    city: "Fullerton",
    ppsf: 673,
    note: "Amerige Heights median sale price $1,571,675 and $673 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  brea: {
    name: "Brea",
    city: "Brea",
    ppsf: 584,
    note: "Brea median sale price $1,144,170 and $584 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  placentia: {
    name: "Placentia",
    city: "Placentia",
    ppsf: 575,
    note: "Placentia median sale price $1,104,199 and $575 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  lahabra: {
    name: "La Habra",
    city: "La Habra",
    ppsf: 571,
    note: "La Habra median sale price $844,387 and $571 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  gardengrove: {
    name: "Garden Grove",
    city: "Garden Grove",
    ppsf: 638,
    note: "Garden Grove median sale price $1,009,268 and $638 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "west-garden-grove": {
    name: "West Garden Grove",
    city: "Garden Grove",
    ppsf: 720,
    note: "West Garden Grove median sale price $1,084,430 and $720 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  westminster: {
    name: "Westminster",
    city: "Westminster",
    ppsf: 642,
    note: "Westminster median sale price $1,111,694 and $642 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  santaana: {
    name: "Santa Ana",
    city: "Santa Ana",
    ppsf: 577,
    note: "Santa Ana median sale price $856,379 and $577 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "downtown-santa-ana": {
    name: "Downtown Santa Ana",
    city: "Santa Ana",
    ppsf: 425,
    note: "Downtown Santa Ana median sale price $498,738 and $425 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "riverview-west": {
    name: "Riverview West",
    city: "Santa Ana",
    ppsf: 569,
    note: "Riverview West median sale price $829,065 and $569 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  stanton: {
    name: "Stanton",
    city: "Stanton",
    ppsf: 560,
    note: "Stanton median sale price $681,006 and $560 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  lapalma: {
    name: "La Palma",
    city: "La Palma",
    ppsf: 581,
    note: "La Palma median sale price $1,264,583 and $581 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  westcliff: {
    name: "Westcliff",
    city: "Newport Beach",
    ppsf: 1468,
    note: "Westcliff median sale price $4,295,000 and $1,468 per sq ft from TEAMIRI’s CRMLS window, Jan. 1 through Nov. 4, 2026. Checked Dec. 30, 2026.",
  },
  eastbluff: {
    name: "Eastbluff and Back Bay",
    city: "Newport Beach",
    ppsf: 1010,
    note: "Eastbluff median sale price about $1,620,000 and about $1,010 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "newport-heights": {
    name: "Newport Heights",
    city: "Newport Beach",
    ppsf: 1100,
    note: "Newport Heights median sale price $3,315,759 and about $1,100 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  balboa: {
    name: "Balboa Island and Peninsula",
    city: "Newport Beach",
    ppsf: 2480,
    note: "Balboa Island median sale price $4,120,336 and about $2,480 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "corona-del-mar": {
    name: "Corona del Mar",
    city: "Newport Beach",
    ppsf: 1853,
    note: "Corona del Mar ZIP 92625 median sale price $4,122,877 and $1,853 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
  "newport-coast": {
    name: "Newport Coast",
    city: "Newport Beach",
    ppsf: 1340,
    note: "Newport Coast median sale price $3,858,201 and about $1,340 per sq ft, all home types, three months ending November 2026. Source: Redfin, checked Dec. 30, 2026.",
  },
};

const CONDITION = {
  "needs-work": 0.9,
  average: 1,
  updated: 1.07,
  renovated: 1.14,
};

function marketFor(id) {
  return MARKETS[id] || MARKETS["costa-mesa"];
}

function money(value) {
  return Math.round(Number(value) || 0);
}

function localEstimate(input) {
  const market = marketFor(input.neighborhood);
  const sqft = Math.max(400, Number(input.sqft) || 0);
  const beds = Number(input.beds) || 0;
  const baths = Number(input.baths) || 0;
  const lot = Number(input.lot) || 0;
  const condition = CONDITION[input.condition] || 1;
  const renovations = Array.isArray(input.renovations) ? input.renovations : [];
  let factor = condition;
  if (renovations.includes("kitchen")) factor += 0.03;
  if (renovations.includes("baths")) factor += 0.02;
  if (renovations.includes("systems")) factor += 0.02;
  if (lot >= 7000) factor += 0.03;
  if (beds >= 4) factor += 0.01;
  if (baths >= 3) factor += 0.01;
  const mid = money(sqft * market.ppsf * factor);
  return {
    source: "neighborhood-benchmark",
    sourceLabel: "Labeled late-2026 neighborhood benchmark",
    market: market.name,
    low: money(mid * 0.92),
    high: money(mid * 1.08),
    mid,
    summary: `${market.note} This ballpark starts from that labeled price per square foot, then adjusts for the size, condition, and renovations entered. It is not a set of sold comps.`,
    comps: [],
    disclaimer: DISCLAIMER,
  };
}

function publicComps(list) {
  return (Array.isArray(list) ? list : []).slice(0, 5).map((comp) => ({
    beds: comp.bedrooms ?? null,
    baths: comp.bathrooms ?? null,
    sqft: comp.squareFootage ?? null,
    price: comp.price ?? comp.lastSalePrice ?? null,
    distance: comp.distance ?? null,
  }));
}

async function rentcastEstimate(input) {
  const key = String(process.env.RENTCAST_API_KEY || "").trim();
  if (!key || !input.address) return null;
  const city = marketFor(input.neighborhood).city || "Costa Mesa";
  const address = new RegExp(city, "i").test(input.address) ? input.address : `${input.address}, ${city}, CA`;
  const params = new URLSearchParams({ address, compCount: "5" });
  if (input.beds) params.set("bedrooms", String(input.beds));
  if (input.baths) params.set("bathrooms", String(input.baths));
  if (input.sqft) params.set("squareFootage", String(input.sqft));
  const res = await fetch(`https://api.rentcast.io/v1/avm/value?${params}`, {
    headers: { Accept: "application/json", "X-Api-Key": key },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const mid = money(data.price);
  if (!mid) return null;
  const comps = publicComps(data.comparables);
  const prices = comps.map((comp) => Number(comp.price)).filter((n) => n > 0);
  const summary = prices.length
    ? `Public-records value model with ${prices.length} nearby comparable sales. Comparable prices in this pull run from about $${Math.min(...prices).toLocaleString("en-US")} to $${Math.max(...prices).toLocaleString("en-US")}. Owner names and street addresses are not shown.`
    : `Public-records value model returned a range for this ${marketFor(input.neighborhood).city || "Costa Mesa"} address. Owner names are not shown.`;
  return {
    source: "rentcast",
    sourceLabel: "RentCast public-records value model",
    market: marketFor(input.neighborhood).name,
    low: money(data.priceRangeLow || mid * 0.94),
    high: money(data.priceRangeHigh || mid * 1.06),
    mid,
    summary,
    comps,
    disclaimer: DISCLAIMER,
  };
}

async function estimateHome(input) {
  try {
    const remote = await rentcastEstimate(input);
    if (remote) return remote;
  } catch (err) {
    // Fall through to the labeled neighborhood model.
  }
  return localEstimate(input);
}

function leadStorePath() {
  if (process.env.LEAD_STORE_PATH) return process.env.LEAD_STORE_PATH;
  if (process.env.VERCEL) return path.join("/tmp", "propertytrue-leads.json");
  return path.join(__dirname, "..", ".data", "propertytrue-leads.json");
}

function readLeadFile() {
  try {
    return JSON.parse(fs.readFileSync(leadStorePath(), "utf8"));
  } catch (err) {
    return { leads: [] };
  }
}

function writeLeadFile(store) {
  const file = leadStorePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(store, null, 2));
}

async function leadBlob(method, body) {
  const token = String(process.env.BLOB_READ_WRITE_TOKEN || "").trim();
  if (!token) return null;
  const url = "https://blob.vercel-storage.com/propertytrue-leads.json";
  if (method === "GET") {
    const res = await fetch(`${url}?download=1`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 404) return { leads: [] };
    if (!res.ok) return null;
    return res.json();
  }
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "x-vercel-blob-access": "private",
    },
    body: JSON.stringify(body),
  });
  return res.ok;
}

async function loadLeads() {
  const remote = await leadBlob("GET");
  if (remote && Array.isArray(remote.leads)) return remote;
  return readLeadFile();
}

async function saveLeads(store) {
  const wrote = await leadBlob("PUT", store);
  if (!wrote) writeLeadFile(store);
  return Boolean(wrote) || !process.env.VERCEL;
}

function leadHtml(subject, fields) {
  const rows = Object.entries(fields)
    .filter(([, value]) => value != null && value !== "")
    .map(([key, value]) => `<tr><td>${key}</td><td>${Array.isArray(value) ? value.join(", ") : String(value)}</td></tr>`)
    .join("");
  return `<p>${subject}</p><table border="1" cellpadding="6" cellspacing="0">${rows}</table>`;
}

async function notifyJustin(subject, fields) {
  const clean = {};
  for (const [key, value] of Object.entries(fields || {})) {
    if (key === "_honey" || key === "_captcha" || key === "_template") continue;
    if (value == null || value === "") continue;
    clean[key] = value;
  }
  const record = {
    id: newToken(),
    receivedAt: new Date().toISOString(),
    subject,
    fields: clean,
  };
  const store = await loadLeads();
  store.leads = Array.isArray(store.leads) ? store.leads : [];
  store.leads.push(record);
  if (store.leads.length > 500) store.leads = store.leads.slice(-500);
  const stored = await saveLeads(store);
  let emailed = false;
  try {
    emailed = await sendResend("justin@brandastic.com", subject, leadHtml(subject, clean));
  } catch (err) {
    emailed = false;
  }
  if (!stored && !emailed) throw new Error("lead delivery failed");
  return { stored, emailed, id: record.id };
}

function storePath() {
  if (process.env.COSTAMESA_STORE_PATH) return process.env.COSTAMESA_STORE_PATH;
  if (process.env.VERCEL) return path.join("/tmp", "costamesa-equity.json");
  return path.join(__dirname, "..", ".data", "costamesa-equity.json");
}

function readStore() {
  try {
    return JSON.parse(fs.readFileSync(storePath(), "utf8"));
  } catch (err) {
    return { signups: [] };
  }
}

function writeStore(store) {
  const file = storePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(store, null, 2));
}

async function blobStore(method, body) {
  const token = String(process.env.BLOB_READ_WRITE_TOKEN || "").trim();
  if (!token) return null;
  const url = "https://blob.vercel-storage.com/costamesa-equity.json";
  if (method === "GET") {
    const res = await fetch(`${url}?download=1`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 404) return { signups: [] };
    if (!res.ok) return null;
    return res.json();
  }
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "x-vercel-blob-access": "private",
    },
    body: JSON.stringify(body),
  });
  return res.ok;
}

async function loadSignups() {
  const remote = await blobStore("GET");
  if (remote && Array.isArray(remote.signups)) return remote;
  return readStore();
}

async function saveSignups(store) {
  const wrote = await blobStore("PUT", store);
  if (!wrote) writeStore(store);
  return Boolean(wrote) || !process.env.VERCEL;
}

function newToken() {
  return crypto.randomBytes(16).toString("hex");
}

function canSpamFooter(unsubscribeUrl) {
  return [
    "PropertyTrue, Costa Mesa, CA.",
    "You asked for a monthly home equity report.",
    `Unsubscribe: ${unsubscribeUrl}`,
    "Questions: justin@brandastic.com",
  ].join(" ");
}

async function sendResend(to, subject, html) {
  const key = String(process.env.RESEND_API_KEY || "").trim();
  if (!key) return false;
  const from = String(process.env.RESEND_FROM || "PropertyTrue <justin@brandastic.com>").trim();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  return res.ok;
}

function chartHtml(signup, estimate) {
  const points = Array.isArray(signup.history) ? signup.history : [];
  const rows = points
    .map((point) => `<tr><td>${point.month}</td><td>$${Number(point.value).toLocaleString("en-US")}</td><td>$${Number(signup.purchasePrice).toLocaleString("en-US")}</td></tr>`)
    .join("");
  return `<p>Estimated value this month: about $${estimate.low.toLocaleString("en-US")} to $${estimate.high.toLocaleString("en-US")}.</p>
    <p>${estimate.summary}</p>
    <table border="1" cellpadding="6" cellspacing="0"><thead><tr><th>Month</th><th>Estimated value</th><th>Purchase price</th></tr></thead><tbody>${rows}</tbody></table>
    <p>${DISCLAIMER}</p>`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") return resolve(req.body);
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
}

module.exports = {
  DISCLAIMER,
  MARKETS,
  estimateHome,
  notifyJustin,
  loadSignups,
  saveSignups,
  newToken,
  canSpamFooter,
  sendResend,
  chartHtml,
  money,
  readBody,
};
