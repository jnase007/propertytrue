const CACHE = new Map();
const CACHE_MS = 6 * 60 * 60 * 1000;
const SNA = { name: "John Wayne Airport", lat: 33.6757, lon: -117.8682 };

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

async function fetchJson(url, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (res.status === 429) {
      const err = new Error("rate");
      err.code = "rate";
      throw err;
    }
    if (!res.ok) throw new Error("upstream " + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function miles(lat1, lon1, lat2, lon2) {
  const toRad = (n) => (n * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

function districtNames(geographies) {
  const pick = (key) =>
    ((geographies && geographies[key]) || [])
      .map((row) => row.NAME)
      .filter(Boolean);
  return {
    unified: pick("Unified School Districts"),
    elementary: pick("Elementary School Districts"),
    secondary: pick("Secondary School Districts"),
  };
}

function levelOf(school) {
  const level = String(school.SchoolLevel || "");
  if (level === "Elementary") return "elementary";
  if (level === "Middle") return "middle";
  if (level === "High") return "high";
  return "";
}

function usableSchool(school) {
  if (String(school.Status || "") !== "Active") return false;
  if (String(school.Virtual || "") === "F") return false;
  const name = String(school.SchoolName || "");
  const type = String(school.SchoolType || "");
  if (/special education|independent study|county community|opportunity|virtual|alternative|adult|workforce|continuation/i.test(name + " " + type)) return false;
  if (type && !/^(Elementary|Middle|Intermediate\/Middle\/Junior High|High Schools \(Public\)|High School|High)$/i.test(type)) return false;
  return Boolean(levelOf(school));
}

async function geocode(address) {
  const url =
    "https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?address=" +
    encodeURIComponent(address) +
    "&benchmark=Public_AR_Current&vintage=Current_Current&layers=" +
    encodeURIComponent("Unified School Districts,Elementary School Districts,Secondary School Districts") +
    "&format=json";
  const data = await fetchJson(url, 12000);
  const match = data && data.result && data.result.addressMatches && data.result.addressMatches[0];
  if (!match) return null;
  return {
    matchedAddress: match.matchedAddress,
    lat: Number(match.coordinates.y),
    lon: Number(match.coordinates.x),
    districts: districtNames(match.geographies),
  };
}

async function nearbySchools(lat, lon) {
  const url =
    "https://services3.arcgis.com/fdvHcZVgB2QSRNkL/arcgis/rest/services/SchoolSites2526/FeatureServer/0/query?" +
    new URLSearchParams({
      where: "Status='Active'",
      geometry: lon + "," + lat,
      geometryType: "esriGeometryPoint",
      inSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      distance: "8000",
      units: "esriSRUnit_Meter",
      outFields: "SchoolName,SchoolLevel,SchoolType,Latitude,Longitude,DistrictName,Virtual,Status,City,FedID",
      returnGeometry: "false",
      resultRecordCount: "120",
      f: "json",
    });
  const data = await fetchJson(url, 12000);
  const rows = (data.features || [])
    .map((feature) => feature.attributes || {})
    .filter(usableSchool)
    .map((school) => ({
      name: school.SchoolName,
      level: levelOf(school),
      district: school.DistrictName || "",
      city: school.City || "",
      miles: Math.round(miles(lat, lon, Number(school.Latitude), Number(school.Longitude)) * 100) / 100,
      ncesId: school.FedID || "",
    }))
    .sort((a, b) => a.miles - b.miles);

  const grouped = { elementary: [], middle: [], high: [] };
  rows.forEach((school) => {
    if (grouped[school.level].length < 3) grouped[school.level].push(school);
  });
  return grouped;
}

async function ncesNearby(lat, lon) {
  const url =
    "https://nces.ed.gov/opengis/rest/services/K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2324/MapServer/0/query?" +
    new URLSearchParams({
      where: "1=1",
      geometry: lon + "," + lat,
      geometryType: "esriGeometryPoint",
      inSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      distance: "8000",
      units: "esriSRUnit_Meter",
      outFields: "NCESSCH,NAME,CITY,LAT,LON",
      returnGeometry: "false",
      resultRecordCount: "40",
      f: "json",
    });
  try {
    const data = await fetchJson(url, 10000);
    return (data.features || []).map((feature) => feature.attributes && feature.attributes.NCESSCH).filter(Boolean);
  } catch (err) {
    return [];
  }
}

async function drive(from, to) {
  const url =
    "https://router.project-osrm.org/route/v1/driving/" +
    from.lon +
    "," +
    from.lat +
    ";" +
    to.lon +
    "," +
    to.lat +
    "?overview=false";
  const data = await fetchJson(url, 10000);
  const route = data && data.routes && data.routes[0];
  if (!route) return null;
  return {
    name: to.name,
    miles: Math.round((route.distance / 1609.34) * 10) / 10,
    minutes: Math.max(1, Math.round(route.duration / 60)),
  };
}

async function anchorPoint(label) {
  const text = String(label || "").trim();
  if (!text || /john wayne|sna\b/i.test(text)) return SNA;
  const geo = await geocode(text);
  if (!geo) return null;
  return { name: text, lat: geo.lat, lon: geo.lon };
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST" && req.method !== "GET") {
    send(res, 405, { error: "Use POST." });
    return;
  }
  try {
    const input = req.method === "GET" ? Object.fromEntries(new URL(req.url, "http://local").searchParams) : await readBody(req);
    const address = String(input.address || "").trim();
    if (address.length < 8) {
      send(res, 400, { error: "Enter a street address with a city or ZIP code." });
      return;
    }
    const anchors = []
      .concat(input.anchors || input.commute || [])
      .flatMap((item) => String(item).split("|"))
      .map((item) => item.trim())
      .filter(Boolean);
    const cacheKey = address.toLowerCase() + "|" + anchors.join("|").toLowerCase();
    const cached = CACHE.get(cacheKey);
    if (cached && Date.now() - cached.at < CACHE_MS) {
      send(res, 200, cached.body);
      return;
    }

    const place = await geocode(address);
    if (!place) {
      send(res, 404, { error: "That address did not match a Census location. Check the street, city, and ZIP, then try again." });
      return;
    }

    const [schools, ncesIds] = await Promise.all([nearbySchools(place.lat, place.lon), ncesNearby(place.lat, place.lon)]);
    const nces = new Set(ncesIds);
    Object.keys(schools).forEach((level) => {
      schools[level] = schools[level].map((school) => ({
        ...school,
        ncesListed: school.ncesId ? nces.has(school.ncesId) : false,
      }));
    });

    const destinations = [SNA];
    for (const label of anchors) {
      if (/john wayne|sna\b/i.test(label)) continue;
      try {
        const point = await anchorPoint(label);
        if (point) destinations.push(point);
      } catch (err) {
        /* keep the airport result even if an extra anchor cannot be geocoded */
      }
    }

    const commutes = [];
    let commuteNote = "";
    for (const dest of destinations) {
      try {
        const route = await drive(place, dest);
        if (route) commutes.push(route);
      } catch (err) {
        commuteNote =
          err && err.code === "rate"
            ? "Drive times are temporarily limited. School results are still shown. Try the commute again in a minute."
            : "Drive time could not be calculated just now. School results are still shown.";
      }
    }

    const districtLabel =
      [
        ...place.districts.unified,
        ...place.districts.elementary,
        ...place.districts.secondary,
      ].filter((name, index, all) => name && all.indexOf(name) === index).join(" and ") ||
      "the school district";

    const body = {
      matchedAddress: place.matchedAddress,
      districts: place.districts,
      schools,
      commutes,
      commuteNote,
      note:
        "Nearest schools by distance. Attendance boundaries can differ; confirm with " + districtLabel + ".",
      sources: {
        geocoder: "U.S. Census Geocoder",
        schools: "California Department of Education public school locations, checked against NCES EDGE",
        routing: "OSRM",
      },
    };
    CACHE.set(cacheKey, { at: Date.now(), body });
    send(res, 200, body);
  } catch (err) {
    const rate = err && err.code === "rate";
    send(res, rate ? 429 : 502, {
      error: rate
        ? "The lookup service is busy. Wait a minute and try again."
        : "The lookup could not be completed. Try again in a moment.",
    });
  }
};
