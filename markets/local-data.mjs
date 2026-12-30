import { NEIGHBORHOODS } from "../costamesa/data/neighborhoods.mjs";
import { IRVINE_VILLAGES, IRVINE_CITY } from "./irvine.mjs";
import { NEWPORT_AREAS, NEWPORT_CITY } from "./newport.mjs";
import { CORONA_DEL_MAR_AREAS, CORONA_DEL_MAR_CITY } from "./corona-del-mar.mjs";
import { LAGUNA_BEACH_AREAS, LAGUNA_BEACH_CITY } from "./laguna-beach.mjs";
import { LAGUNA_NIGUEL_AREAS, LAGUNA_NIGUEL_CITY } from "./laguna-niguel.mjs";
import { HUNTINGTON_BEACH_AREAS, HUNTINGTON_BEACH_CITY } from "./huntington-beach.mjs";
import { MISSION_VIEJO_AREAS, MISSION_VIEJO_CITY } from "./mission-viejo.mjs";
import { DANA_POINT_AREAS, DANA_POINT_CITY } from "./dana-point.mjs";

const ACS = "U.S. Census Bureau, ACS 2020–2024 5-year estimates, table B25064, median gross rent. Checked Dec. 30, 2026.";
const FEMA = "https://msc.fema.gov/portal/search";
const CALFIRE = "https://osfm.fire.ca.gov/what-we-do/community-wildfire-preparedness-and-mitigation/fire-hazard-severity-zones";

export const CITIES = {
  costamesa: {
    name: "Costa Mesa",
    base: "/costamesa",
    rent: "$2,446",
    rentNote: `Costa Mesa city median gross rent, ${ACS} Margin of error ±$39.`,
    schools: "Newport-Mesa Unified School District assigns schools by home address. Use the district school locator. A neighborhood name does not assign a school.",
    schoolLinks: [
      ["NMUSD schools and feeder chart", "https://web.nmusd.us/schools"],
      ["NMUSD school locator", "https://web.nmusd.us/schools/school-locator"],
    ],
    hoa: "HOA and CC&R status is a parcel fact. Some tracts and townhome projects have associations. This page does not publish a neighborhood-wide dues range because no citywide dues schedule was found.",
    mello: "No Costa Mesa neighborhood Mello-Roos range is published here. Check the Orange County tax bill for the parcel.",
    flood: "Flood zone is a parcel fact. Look up the address on the FEMA Flood Map Service Center. A finding for one address does not cover the neighborhood.",
    fire: "Fire-hazard zone is a parcel fact. Costa Mesa materials say the city received CAL FIRE’s local map on March 24, 2025, and moved to adopt Ordinance 2025-03. Check the city map for the address.",
    insurance: "Insurance cost depends on the parcel, the policy, and current carrier rules. This page does not publish a premium.",
    adu: "Costa Mesa permits ADUs in residential and mixed-use zones when the code is met. City materials list a 150-square-foot minimum. A detached ADU on a single-family lot is generally capped at 1,200 square feet. An ADU may not be rented for fewer than 31 days.",
    sb9: "Costa Mesa municipal code section 13-265.5 provides for ministerial urban lot splits in single-family zones when the standards are met, including two parcels no smaller than 1,200 square feet and a recorded owner-occupancy affidavit for three years.",
    str: "Costa Mesa defines a short-term rental as a residential rental of less than 30 days and generally prohibits STRs, with a narrow home-sharing exception described by the city. Verified violations can draw fines up to $1,000 a day.",
    rulesLinks: [
      ["Costa Mesa ADU page", "https://www.costamesaca.gov/government/departments-and-divisions/economic-and-development-services/planning/accessory-dwelling-units-adu"],
      ["Costa Mesa short-term rentals", "https://www.costamesaca.gov/trending/short-term-rentals"],
    ],
    commute: "Job centers used for orientation: John Wayne Airport, Irvine Spectrum, and downtown Los Angeles. This page does not publish one drive time, because traffic and the starting block change the trip. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Costa Mesa planning docket for a specific project.",
    priceNote: "Costa Mesa figures are approximate late-2026 list-price benchmarks from Justin Nassie’s research compiled Dec. 29, 2026. They are not closed sales and not live MLS data.",
    lat: 33.6411,
    lon: -117.9187,
  },
  irvine: {
    name: "Irvine",
    base: "/irvine",
    rent: "$2,997",
    rentNote: `Irvine city median gross rent, ${ACS} Margin of error ±$51.`,
    schools: "Irvine Unified School District assigns neighborhood schools by address for 2026–2027. Use the district school locator. A village name does not assign a school.",
    schoolLinks: [
      ["IUSD school boundaries and locator", "https://iusd.org/about/iusd-enrollment/school-boundaries-assignments"],
      ["IUSD schools", "https://iusd.org/schools"],
    ],
    hoa: "Many Irvine villages have association dues. Confirm current dues, rules, and any special tax for the specific home. No village-wide dues range is published here.",
    mello: "The City of Irvine administers Community Facilities Districts, also called Mello-Roos. City pages name CFD No. 2013-3 for Great Park and the Great Park Neighborhoods, CFD No. 2004-1 for Central Park, and CFD No. 2005-2 for Columbus Grove. The city says the Great Park CFD charge can increase by up to 2% a year. This page does not publish a dollar amount for a specific home.",
    flood: "Flood zone is a parcel fact. Look up the address on the FEMA Flood Map Service Center.",
    fire: "Fire-hazard zone is a parcel fact. Check the CAL FIRE hazard map and the disclosure for the address. Portola Springs’ Redfin page, checked Dec. 30, 2026, rates wildfire risk as major for that neighborhood; that rating is not a parcel determination.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Irvine reviews ADU and junior ADU applications under state ADU law. Zoning chapter 3-26 was replaced by Ordinance No. 25-22 on Sept. 9, 2025. Confirm current standards with Irvine Planning.",
    sb9: "Lot-split eligibility depends on the parcel, the zone, and current state and city rules. Confirm with Irvine Planning before relying on a split.",
    str: "Irvine prohibits short-term rentals of fewer than 31 consecutive days in residential zones, and prohibits advertising them. The city lists administrative fines of $1,500 for each day a violation continues.",
    rulesLinks: [
      ["Irvine short-term rentals", "https://cityofirvine.gov/code-enforcement/short-term-rentals"],
      ["Irvine ADU project page", "https://cityofirvine.gov/building-permits-and-inspections/project-constructing-accessory-dwelling-unit-adu"],
      ["Irvine CFD page", "https://cityofirvine.gov/administrative-services-department/community-facilities-district-and-19131915-act-assessment"],
      ["Great Park CFDs", "https://www.cityofirvine.gov/index.php/great-park/community-facilities-districts"],
    ],
    commute: "Job centers used for orientation: John Wayne Airport, Irvine Spectrum, and downtown Los Angeles. This page does not publish one drive time. Open directions for the address.",
    pipeline: "Irvine’s planning-areas map is the city reference for village boundaries. No village-wide project count is published here.",
    priceNote: "Irvine figures are Redfin median sale prices for all home types over the three months ending November 2026, checked Dec. 30, 2026. Not live MLS data.",
    lat: 33.6846,
    lon: -117.8265,
  },
  newportbeach: {
    name: "Newport Beach",
    base: "/newportbeach",
    rent: "$3,316",
    rentNote: `Newport Beach city median gross rent, ${ACS} Margin of error ±$90.`,
    schools: "Newport-Mesa Unified School District assigns schools by home address. Use the district locator.",
    schoolLinks: [
      ["NMUSD schools and feeder chart", "https://web.nmusd.us/schools"],
      ["NMUSD school locator", "https://web.nmusd.us/schools/school-locator"],
    ],
    hoa: "HOA status varies by tract. Confirm dues and CC&Rs for the parcel. No neighborhood-wide dues range is published here.",
    mello: "No neighborhood Mello-Roos range is published here. Check the parcel tax bill.",
    flood: "Flood zone is a parcel fact. Harbor and bay parcels need an address-level FEMA lookup.",
    fire: "Fire-hazard zone is a parcel fact. Check the CAL FIRE map and the disclosure for the address.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Newport Beach municipal code section 20.48.200 says an ADU or junior ADU shall not be rented for 30 days or less. The city’s ADU summary says short-term lodging is prohibited for these units. A deed restriction is required before the building permit.",
    sb9: "Lot-split eligibility depends on the parcel and current city and state rules. Confirm with Newport Beach Planning.",
    str: "Newport Beach requires a short-term lodging permit to advertise or rent a lodging unit for 30 consecutive days or less. An accessory dwelling unit is not a lodging unit under chapter 5.95. After June 1, 2004, new permits are limited on many single-unit residential parcels unless a prior permit was not revoked.",
    rulesLinks: [
      ["Newport Beach ADU summary", "https://www.newportbeachca.gov/home/showdocument?id=66572"],
      ["Newport Beach short-term lodging code", "https://ecode360.com/50128483"],
    ],
    commute: "Job centers used for orientation: John Wayne Airport, Irvine Spectrum, and downtown Los Angeles. This page does not publish one drive time. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Newport Beach planning docket.",
    priceNote: "Newport Beach figures on these guides are the labeled medians already published on each page, checked Dec. 30, 2026. Not live MLS data.",
    lat: 33.6189,
    lon: -117.9289,
  },
  coronadelmar: {
    name: "Corona del Mar",
    base: "/coronadelmar",
    rent: "$3,316",
    rentNote: `Corona del Mar is in Newport Beach. The rent figure is the Newport Beach city median gross rent, not a Corona del Mar median. ${ACS} Margin of error ±$90.`,
    schools: "Newport-Mesa Unified’s Corona del Mar zone lists Corona del Mar High, Corona del Mar Middle, and elementaries including Andersen, Eastbluff, Harbor View, Lincoln, and Newport Coast. Assignment is by address.",
    schoolLinks: [
      ["NMUSD schools and feeder chart", "https://web.nmusd.us/schools"],
      ["NMUSD school locator", "https://web.nmusd.us/schools/school-locator"],
    ],
    hoa: "Some Corona del Mar communities have associations, including gated tracts. Confirm dues and rules for the parcel.",
    mello: "No neighborhood Mello-Roos range is published here. Check the parcel tax bill.",
    flood: "Flood and coastal-hazard status is a parcel fact. Look up the address on the FEMA Flood Map Service Center.",
    fire: "Fire-hazard zone is a parcel fact. Check the CAL FIRE map for the address.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Corona del Mar follows Newport Beach ADU rules. An ADU or junior ADU shall not be rented for 30 days or less.",
    sb9: "Lot-split eligibility depends on the parcel and current Newport Beach and state rules.",
    str: "Corona del Mar follows Newport Beach short-term lodging rules. A permit is required, and an ADU is not a lodging unit under chapter 5.95.",
    rulesLinks: [
      ["Newport Beach ADU summary", "https://www.newportbeachca.gov/home/showdocument?id=66572"],
      ["Newport Beach short-term lodging code", "https://ecode360.com/50128483"],
    ],
    commute: "Job centers used for orientation: John Wayne Airport, Irvine Spectrum, and downtown Los Angeles. This page does not publish one drive time. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Newport Beach planning docket.",
    priceNote: "Corona del Mar figures are the labeled medians already published on each page. Not live MLS data.",
    lat: 33.5995,
    lon: -117.8728,
  },
  lagunabeach: {
    name: "Laguna Beach",
    base: "/lagunabeach",
    rent: null,
    rentNote: "A Laguna Beach city median gross rent was not confirmed from the Census table on this update. Use ACS table B25064 on data.census.gov before relying on a rent figure. Emerald Bay is outside the Laguna Beach city limits.",
    schools: "Laguna Beach Unified serves the city with El Morro Elementary, Top of the World Elementary, Thurston Middle School, and Laguna Beach High School. Assignment is by the district boundary maps. Emerald Bay’s school assignment should be confirmed for the address, because the community is outside the city limits.",
    schoolLinks: [
      ["Laguna Beach USD", "https://www.lbusd.org/"],
      ["LBUSD school boundaries", "https://www.lbusd.org/enrollment/school-boundaries"],
    ],
    hoa: "Gated communities and some tracts have associations. Confirm dues and rules for the parcel.",
    mello: "No neighborhood Mello-Roos range is published here. Check the parcel tax bill.",
    flood: "Flood and coastal-hazard status is a parcel fact. Look up the address on the FEMA Flood Map Service Center.",
    fire: "Fire-hazard zone is a parcel fact. Hillside addresses need the CAL FIRE map and the disclosure for that parcel.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Laguna Beach ADU rules are in urgency ordinance 1713, which replaced chapter 25.17 for applications filed on or after March 12, 2025. Confirm the current ADU rental rule with the city before relying on a short rental.",
    sb9: "Lot-split eligibility depends on the parcel, coastal rules, and current city standards. Confirm with Laguna Beach Planning.",
    str: "Laguna Beach allows short-term lodging only in listed zoning districts, with a permit. Chapter 25.23 caps citywide short-term lodgings at 300, not including home-share units, and allows up to 165 home-share units in permitted districts. Chapter 5.84 adds a license, effective July 1, 2025, with enforcement beginning Oct. 1, 2025.",
    rulesLinks: [
      ["Laguna Beach short-term lodging", "https://www.lagunabeachcity.net/government/departments/community-development/planning-zoning/current-projects/short-term-lodging"],
      ["Laguna Beach chapter 25.23", "https://ecode360.com/42900204"],
    ],
    commute: "Job centers used for orientation: John Wayne Airport, Irvine Spectrum, and downtown Los Angeles. This page does not publish one drive time. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Laguna Beach planning docket.",
    priceNote: "Laguna Beach figures are the labeled medians already published on each page. Not live MLS data.",
    lat: 33.5427,
    lon: -117.7854,
  },
  lagunaniguel: {
    name: "Laguna Niguel",
    base: "/lagunaniguel",
    rent: "$2,903",
    rentNote: `Laguna Niguel city median gross rent, ${ACS} Margin of error ±$83.`,
    schools: "The City of Laguna Niguel says residents are served by Capistrano Unified. The city lists six elementary schools in the city, Niguel Hills Middle School, and high schools Aliso Niguel and Dana Hills. Assignment depends on the address. Use the CUSD school locator.",
    schoolLinks: [
      ["CUSD school locator", "https://www.capousd.org/Schools/School-Locator/index.html"],
      ["City of Laguna Niguel schools", "https://www.cityoflagunaniguel.org/292/Schools"],
    ],
    hoa: "Many Laguna Niguel tracts have associations. Confirm dues and rules for the parcel. No neighborhood-wide dues range is published here.",
    mello: "No neighborhood Mello-Roos range is published here. Check the parcel tax bill.",
    flood: "Flood zone is a parcel fact. Look up the address on the FEMA Flood Map Service Center.",
    fire: "Fire-hazard zone is a parcel fact. Check the CAL FIRE map for the address.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Laguna Niguel requires an ADU permit and a building permit. The city says short-term lodging is prohibited and an ADU may not be rented for less than 30 days.",
    sb9: "Lot-split eligibility depends on the parcel and current city and state rules. Confirm with Laguna Niguel Planning.",
    str: "Laguna Niguel Ordinance No. 2017-187 prohibits short-term rentals of less than 30 consecutive days in residential zoning districts, including rentals that existed when the ordinance was adopted.",
    rulesLinks: [
      ["Laguna Niguel ADU page", "https://www.cityoflagunaniguel.org/1684/Building-an-ADU"],
      ["Ordinance 2017-187", "https://www.cityoflagunaniguel.org/DocumentCenter/View/15938/Ordinance-No-2017-187-Short-Term-Rentals"],
    ],
    commute: "Job centers used for orientation: John Wayne Airport, Irvine Spectrum, and downtown Los Angeles. This page does not publish one drive time. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Laguna Niguel planning docket.",
    priceNote: "Laguna Niguel figures are the labeled medians already published on each page. Not live MLS data.",
    lat: 33.5225,
    lon: -117.7076,
  },
  huntingtonbeach: {
    name: "Huntington Beach",
    base: "/huntingtonbeach",
    rent: "$2,510",
    rentNote: `Huntington Beach city median gross rent, ${ACS} Margin of error ±$50.`,
    schools: "High school assignment is through Huntington Beach Union High School District. Elementary and middle assignment depends on the address and may fall in Huntington Beach City, Ocean View, Fountain Valley, or Westminster school districts. Use the locator for the district that serves the address.",
    schoolLinks: [
      ["HBUHSD school locator", "https://www.hbuhsd.edu/apps/pages/school-locator"],
      ["HBUHSD feeder districts", "https://www.hbuhsd.edu/apps/pages/feeder-districts"],
      ["Huntington Beach City School District enrollment", "https://www.hbcsd.us/enrollment"],
    ],
    hoa: "HOA status varies by tract. Confirm dues and rules for the parcel.",
    mello: "No neighborhood Mello-Roos range is published here. Check the parcel tax bill.",
    flood: "Flood zone is a parcel fact. Harbor and coastal parcels need an address-level FEMA lookup.",
    fire: "Fire-hazard zone is a parcel fact. Check the CAL FIRE map for the address.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Confirm current Huntington Beach ADU standards with the city before designing a unit. This page does not restate a size cap that was not rechecked on this update.",
    sb9: "Lot-split eligibility depends on the parcel and current city and state rules.",
    str: "Huntington Beach defines a short-term rental as 30 or fewer consecutive nights. A city permit is required. Outside Sunset Beach, hosted owner-occupied stays are the allowed form described on the city page. The city lists a $639 initial application fee and a $332 annual renewal, and requires the permit number in listings.",
    rulesLinks: [
      ["Huntington Beach short-term rentals", "https://www.huntingtonbeachca.gov/departments/community_development/building_inspection/permit_center/short-term-rentals.php"],
    ],
    commute: "Job centers used for orientation: John Wayne Airport, Irvine Spectrum, and downtown Los Angeles. This page does not publish one drive time. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Huntington Beach planning docket.",
    priceNote: "Huntington Beach figures are the labeled medians already published on each page. Not live MLS data.",
    lat: 33.6595,
    lon: -117.9988,
  },
  missionviejo: {
    name: "Mission Viejo",
    base: "/missionviejo",
    rent: "$2,839",
    rentNote: "Mission Viejo city median gross rent, U.S. Census Bureau QuickFacts, ACS 2020–2024 5-year estimates. Checked Dec. 30, 2026.",
    schools: "Saddleback Valley Unified School District assigns schools by home address. Use the district school locator. A neighborhood name does not assign a school.",
    schoolLinks: [
      ["SVUSD school locator", "https://www.svusd.org/i-want-to/find-my-childs-school"],
      ["SVUSD schools", "https://www.svusd.org/schools"],
    ],
    hoa: "HOA status varies by tract. Casta del Sol has an association and age-restricted occupancy rules. Confirm dues and rules for the parcel.",
    mello: "No neighborhood Mello-Roos range is published here. Check the parcel tax bill.",
    flood: "Flood zone is a parcel fact. Check the address on the FEMA flood map.",
    fire: "Fire-hazard zone is a parcel fact. Check the CAL FIRE map for the address.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Confirm current Mission Viejo ADU standards with the city before designing a unit. This page does not restate a size cap that was not rechecked on the city site for this update.",
    sb9: "Lot-split eligibility depends on the parcel and current city and state rules.",
    str: "Mission Viejo requires short-term rental operators to collect an 8% transient occupancy tax on stays of 30 consecutive calendar days or less, and to register through the city’s short-term rental portal. Confirm current rules with the city before renting.",
    rulesLinks: [
      ["Mission Viejo transient occupancy tax", "https://www.missionviejo.gov/departments/finance/transient-occupancy-tax"],
    ],
    commute: "This page does not publish one drive time. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Mission Viejo planning docket.",
    priceNote: "Mission Viejo figures are the labeled medians already published on each page. Not live MLS data.",
    lat: 33.6000,
    lon: -117.6720,
  },
  danapoint: {
    name: "Dana Point",
    base: "/danapoint",
    rent: "$3,106",
    rentNote: "Dana Point city median gross rent, U.S. Census Bureau QuickFacts, ACS 2020–2024 5-year estimates. Checked Dec. 30, 2026.",
    schools: "Capistrano Unified School District assigns schools by home address. Use the district school locator. A neighborhood name does not assign a school.",
    schoolLinks: [
      ["Capistrano Unified school locator", "https://www.capousd.org/Schools/School-Locator/"],
    ],
    hoa: "HOA status varies by tract. Confirm dues and rules for the parcel.",
    mello: "No neighborhood Mello-Roos range is published here. Check the parcel tax bill.",
    flood: "Flood zone is a parcel fact. Check the address on the FEMA flood map.",
    fire: "Fire-hazard zone is a parcel fact. Check the CAL FIRE map for the address.",
    insurance: "Insurance cost depends on the parcel and the policy. This page does not publish a premium.",
    adu: "Confirm current Dana Point ADU standards with the city before designing a unit. This page does not restate a size cap that was not rechecked on the city site for this update.",
    sb9: "Lot-split eligibility depends on the parcel and current city and state rules.",
    str: "Dana Point requires a city short-term rental permit. The city page lists a cap of 115 permits in the Coastal Zone and 115 outside the Coastal Zone, with a sub-cap of 60 for non-primary rentals outside the Coastal Zone. Confirm the current cap, waitlist, and HOA rules with the city before renting.",
    rulesLinks: [
      ["Dana Point short-term rentals", "https://www.danapoint.org/Services/Permit-Center/Short-Term-Rentals"],
    ],
    commute: "This page does not publish one drive time. Open directions for the address.",
    pipeline: "No neighborhood-wide development count is published here. Check the Dana Point planning docket.",
    priceNote: "Dana Point figures are the labeled medians already published on each page. Not live MLS data.",
    lat: 33.4672,
    lon: -117.6981,
  },
};

const NOTES = {
  "mesa-verde": {
    schools: "Adams Elementary is at 2850 Club House Road, and Early College High School is a districtwide campus at 2990 Mesa Verde Drive. Nearby campuses named on this guide include California Elementary, TeWinkle Middle, and Estancia High. Assignment is by address.",
    housing: "Late-2026 research lists mid-century ranch single-family as the primary housing type. Later remodels, second stories, and rebuilds appear on some lots.",
    parks: "Mesa Verde Park, 1795 Samar Dr. Fairview Park, 2525 Placentia Ave., is listed by the city as 208 acres.",
    streets: "Inner Loop, Outer Loop, State Streets, and Bird Streets are local street-group names, not school boundaries.",
    insider: "Mesa Verde Country Club and Costa Mesa Country Club are private clubs. A nearby house does not include membership.",
    freeway: "I-405 runs along the northern edge of the broader area. Harbor Boulevard is the main north-south arterial.",
    valueAdd: "Value-add work that fits the published housing description is updating original ranch systems and interiors. Golf adjacency, CC&Rs, and permits are parcel checks.",
    seller: "Buyers comparing Mesa Verde houses often look at ranch condition, yard, and golf outlook. This page does not publish a best month to list.",
    lat: 33.666, lon: -117.934,
  },
  eastside: {
    schools: "Eastside addresses can fall in different Newport-Mesa zones. Nearby campuses named on this guide include Kaiser, Whittier, Woodland, Pomona, and Rea. Confirm with the district locator.",
    housing: "The research describes 1950s cottages, renovated and custom single-family homes, and select townhomes.",
    parks: "Harper Park, Heller Park, Pinkley Park, and Lindbergh Park are city parks named on the Eastside guide. Upper Newport Bay is in Newport Beach, just east.",
    streets: "East 17th Street is the main dining and errand corridor named on this guide.",
    insider: "Eastside Heights, the Island Streets, and Back Bay-adjacent tracts are the micro-pocket names used in the research.",
    freeway: "SR-55 is the Eastside’s nearest freeway.",
    valueAdd: "Older cottages and later rebuilds sit on the same streets, so condition and permits change the comparison.",
    seller: "Buyers comparing Eastside houses often look at rebuild quality, lot, and distance to 17th Street and the Back Bay. This page does not publish a best month to list.",
    lat: 33.646, lon: -117.905,
  },
  westside: {
    schools: "Westside campuses named on this guide include Wilson Elementary, Victoria Elementary, Rea Elementary, and Estancia High. Rea students may go to TeWinkle or Ensign depending on boundary.",
    housing: "The research lists older bungalows, live/work lofts, townhomes, and multifamily housing.",
    parks: "Fairview Park, Lions Park, Marina View Park, Canyon Park, Vista Park, and Talbert Regional Park are named on the Westside guide.",
    streets: "West 19th Street, Placentia Avenue, Victoria Street, and Superior Avenue are orientation streets named on this guide.",
    insider: "The Westside mixes residential streets with older commercial and light-industrial blocks, so the immediate neighbors matter.",
    freeway: "The 405 and local arterials including Placentia Avenue and Victoria Street are the usual routes named on this guide.",
    valueAdd: "Infill and renovation show up in the published housing mix. Zoning and neighboring uses are parcel checks.",
    seller: "Buyers comparing Westside homes often look at housing type and the immediate block. This page does not publish a best month to list.",
    lat: 33.652, lon: -117.938,
  },
  "south-coast-metro": {
    schools: "Confirm the assigned Newport-Mesa schools for the address. A South Coast Metro name does not assign a school.",
    housing: "The research lists condos, townhomes, and tract homes near South Coast Plaza and Segerstrom.",
    parks: "Confirm nearby parks on the city park directory for the address.",
    streets: "Bristol Street and the area near the 405 and 73 are the orientation references on this guide.",
    insider: "South Coast Plaza is at 3333 Bristol Street. Segerstrom Center for the Arts is the nearby arts campus named on Costa Mesa guides.",
    freeway: "I-405 and SR-73 are the nearby freeways named on this guide.",
    valueAdd: "Attached homes and condos are part of the published mix. HOA rules can limit exterior work.",
    seller: "Buyers comparing these homes often look at product type and access to the plaza and freeways. This page does not publish a best month to list.",
    lat: 33.691, lon: -117.889,
  },
  sobeca: {
    schools: "Confirm the assigned Newport-Mesa schools for the address.",
    housing: "The research lists condos, townhomes, older tracts, and multifamily housing.",
    parks: "Confirm nearby parks on the city park directory for the address.",
    streets: "Bristol Street, Baker Street, SoBeCa, the fairgrounds, and Orange Coast College are orientation names on this guide.",
    insider: "The LAB Anti-Mall and The CAMP are on Bristol Street, named on Costa Mesa guides.",
    freeway: "The 405 and 55 area is the freeway reference on this guide.",
    valueAdd: "The published mix includes older tracts and attached homes. Permits and zoning are parcel checks.",
    seller: "Buyers comparing these homes often look at product type and the immediate street. This page does not publish a best month to list.",
    lat: 33.668, lon: -117.903,
  },
  "college-park": {
    schools: "College Park Elementary is at 2380 Notre Dame Road. Costa Mesa Middle and High School is at 2650 Fairview Road. Assignment is still by address.",
    housing: "The research lists single-family tract homes and townhomes near Orange Coast College and the golf course.",
    parks: "Confirm nearby parks on the city park directory for the address.",
    streets: "College Park and Mesa del Mar are the two named areas on this guide.",
    insider: "Orange Coast College and Costa Mesa High are the nearby campuses named on this guide.",
    freeway: "Confirm the nearest on-ramp for the specific block. This guide does not publish one drive time.",
    valueAdd: "Tract-home updates are the value-add pattern that matches the published housing type.",
    seller: "Buyers comparing these homes often look at tract condition and product type. This page does not publish a best month to list.",
    lat: 33.66, lon: -117.915,
  },
  "great-park": {
    schools: "IUSD’s 2026–2027 new-development table assigns Cadence Park to Cadence Park elementary and middle and Portola High; Solis and Rise to Solis Park K-8 and Portola High; and Luna Park by street. Confirm the address in the school locator.",
    housing: "The village guide lists newer attached and detached homes.",
    parks: "The Orange County Great Park is the park named in the village guide.",
    streets: "Great Park neighborhoods named by IUSD include Cadence Park, Luna Park, Rise, and Solis.",
    insider: "City of Irvine materials say CFD 2013-3 encompasses the Great Park and the Great Park Neighborhoods.",
    freeway: "Confirm the nearest freeway for the specific neighborhood. This page does not publish one drive time.",
    valueAdd: "Newer construction is the published housing description. Special taxes and HOA rules are parcel checks.",
    seller: "Buyers comparing Great Park homes often look at product type, special taxes, and school assignment. This page does not publish a best month to list.",
    lat: 33.676, lon: -117.745,
  },
  "portola-springs": {
    schools: "IUSD’s 2026–2027 table assigns Portola Springs Neighborhoods 4 and 5 to Loma Ridge elementary, Jeffrey Trail middle, and Portola High. Confirm the address.",
    housing: "The village guide lists newer foothill homes, many with special taxes.",
    parks: "The village guide places Portola Springs beside open space.",
    streets: "Confirm the neighborhood number for the address. School assignment in the IUSD table is by neighborhood.",
    insider: "Redfin’s Portola Springs page, checked Dec. 30, 2026, rates wildfire risk as major for the neighborhood. Confirm the parcel map.",
    freeway: "Confirm the nearest freeway for the address. This page does not publish one drive time.",
    valueAdd: "Newer foothill homes are the published housing description. Special taxes are a parcel check.",
    seller: "Buyers comparing these homes often look at special taxes, views, and fire disclosure. This page does not publish a best month to list.",
    lat: 33.71, lon: -117.75,
  },
  "bolsa-chica-heil": {
    schools: "Confirm the elementary district and Huntington Beach Union High School District assignment for the address. A Redfin neighborhood name does not assign a school.",
    housing: "Redfin’s Bolsa Chica-Heil area includes lower-priced senior-community homes as well as detached houses. The November 2026 sale count is 4, so the median can move sharply.",
    parks: "Confirm nearby parks on a current city or county map for the address.",
    streets: "Bolsa Chica Street and Heil Avenue are the street references in the Redfin neighborhood name.",
    insider: "Recent Redfin sales in this area include homes on Bolsa Chica Street and nearby streets. Those sales are examples from the source page, not listings.",
    freeway: "Confirm the nearest freeway for the specific block. This page does not publish one drive time.",
    valueAdd: "The published sale mix includes senior-community homes and detached houses. Association rules and unit type are parcel checks.",
    seller: "Buyers comparing homes here need the home type, because senior-community sales and detached sales are not the same market. This page does not publish a best month to list.",
    lat: 33.708, lon: -118.042,
  },
  northwest: {
    schools: "Confirm the elementary district and Huntington Beach Union High School District assignment for the address.",
    housing: "The Northwest guide describes tract homes and condos inland from the Harbour and the wetlands.",
    parks: "Confirm nearby parks on a current city map for the address.",
    streets: "Northwest is Redfin’s neighborhood name for northwest Huntington Beach.",
    insider: "Redfin’s Northwest page, checked Dec. 30, 2026, lists recent sales on streets including Caballero, Canterbury, and Bordeaux. Those are source examples, not listings.",
    freeway: "Confirm the nearest freeway for the specific block. This page does not publish one drive time.",
    valueAdd: "Tract-home and condo updates match the published housing description. Association rules are a parcel check.",
    seller: "Buyers comparing Northwest homes often look at product type. This page does not publish a best month to list.",
    lat: 33.715, lon: -118.01,
  },
  woodbridge: {
    schools: "Confirm the IUSD assignment for the address. Woodbridge High is an IUSD high school; a village name does not assign it.",
    housing: "The village guide lists condos, townhomes, and detached homes around two lakes.",
    parks: "North Lake and South Lake are the village features named by Irvine Company notes on this guide.",
    streets: "Irvine Company notes say Woodbridge is organized around North Lake and South Lake, with four quadrants.",
    insider: "Irvine Company village notes say Woodbridge was established in 1975.",
    freeway: "Confirm the nearest freeway for the address. This page does not publish one drive time.",
    valueAdd: "The all-home median mixes attached and detached homes. HOA rules can limit exterior work.",
    seller: "Buyers comparing Woodbridge homes often look at product type and lake or park proximity. This page does not publish a best month to list.",
    lat: 33.678, lon: -117.805,
  },
};

function money(value) {
  if (typeof value === "number" && value > 0) return `$${value.toLocaleString("en-US")}`;
  return String(value || "Not published");
}

function costaPages() {
  const folder = {
    eastside: "eastside-path",
    "mesa-verde": "mesaverde-path",
    westside: "westside-path",
    "south-coast-metro": "southcoastmetro-path",
    "central-sobeca": "sobeca-path",
    "college-park-mesa-del-mar": "collegepark-path",
  };
  const pathSlug = {
    eastside: "eastside",
    "mesa-verde": "mesa-verde",
    westside: "westside",
    "south-coast-metro": "south-coast-metro",
    "central-sobeca": "sobeca",
    "college-park-mesa-del-mar": "college-park",
  };
  return NEIGHBORHOODS.map((n) => ({
    city: "costamesa",
    slug: pathSlug[n.slug],
    noteKey: pathSlug[n.slug] === "sobeca" ? "sobeca" : pathSlug[n.slug],
    name: n.name,
    href: `/costamesa/${pathSlug[n.slug]}`,
    file: `sites/${folder[n.slug]}/index.html`,
    median: n.median,
    medianNum: null,
    ppsf: n.ppsf,
    housing: n.housing,
    blurb: n.cardBlurb,
    tool: `/costamesa/${pathSlug[n.slug]}/tools/home-value`,
  }));
}

function marketPages(cityKey, areas, folder, city) {
  return areas
    .map((area) => ({
      city: cityKey,
      slug: area.slug,
      noteKey: area.slug,
      name: area.name,
      href: `/${folder.replace("-path", "")}/${area.slug}`,
      file: `sites/${folder}/${area.slug}/index.html`,
      median: area.medianLabel || money(area.median),
      medianNum: area.median || null,
      ppsf: area.ppsfLabel || (area.ppsf ? money(area.ppsf) : "Not published"),
      housing: area.housing,
      blurb: area.blurb,
      tool: `/${folder.replace("-path", "")}/${area.slug}/tools/home-value`,
      priceLabel: area.priceLabel || city.priceNote,
    }));
}

export function allPages() {
  const hubs = Object.values(CITIES).map((city) => ({
    city: Object.keys(CITIES).find((key) => CITIES[key] === city),
    slug: "",
    noteKey: "",
    name: city.name,
    href: city.base,
    file: `sites/${city.base.slice(1)}-path/index.html`,
    median: null,
    ppsf: null,
    housing: null,
    blurb: `${city.name} market guide.`,
    tool: `${city.base}/tools/home-value`,
    hub: true,
  }));
  // Costa Mesa hub tools live under mesa-verde.
  hubs.find((hub) => hub.city === "costamesa").tool = "/costamesa/mesa-verde/tools/home-value";
  hubs.find((hub) => hub.city === "costamesa").file = "sites/costamesa-path/index.html";

  return [
    ...hubs,
    ...costaPages(),
    ...marketPages("irvine", IRVINE_VILLAGES, "irvine-path", CITIES.irvine),
    ...marketPages("newportbeach", NEWPORT_AREAS, "newportbeach-path", CITIES.newportbeach),
    ...marketPages("coronadelmar", CORONA_DEL_MAR_AREAS, "coronadelmar-path", CITIES.coronadelmar),
    ...marketPages("lagunabeach", LAGUNA_BEACH_AREAS, "lagunabeach-path", CITIES.lagunabeach),
    ...marketPages("lagunaniguel", LAGUNA_NIGUEL_AREAS, "lagunaniguel-path", CITIES.lagunaniguel),
    ...marketPages("huntingtonbeach", HUNTINGTON_BEACH_AREAS, "huntingtonbeach-path", CITIES.huntingtonbeach),
    ...marketPages("missionviejo", MISSION_VIEJO_AREAS, "missionviejo-path", CITIES.missionviejo),
    ...marketPages("danapoint", DANA_POINT_AREAS, "danapoint-path", CITIES.danapoint),
  ];
}

export function noteFor(page) {
  return NOTES[page.noteKey] || null;
}

export function cityMedian(cityKey) {
  const map = {
    irvine: IRVINE_CITY,
    newportbeach: NEWPORT_CITY,
    coronadelmar: CORONA_DEL_MAR_CITY,
    lagunabeach: LAGUNA_BEACH_CITY,
    lagunaniguel: LAGUNA_NIGUEL_CITY,
    huntingtonbeach: HUNTINGTON_BEACH_CITY,
    missionviejo: MISSION_VIEJO_CITY,
    danapoint: DANA_POINT_CITY,
  };
  return map[cityKey] || null;
}

export { FEMA, CALFIRE };
