(function () {
  const forms = Array.from(document.querySelectorAll("form")).filter((form) => form.querySelector('[name="address"]'));
  if (!forms.length) return;

  const OC_BOUNDS = { south: 33.38, west: -118.13, north: 33.95, east: -117.41 };
  let catalogPromise = null;

  function catalog() {
    if (!catalogPromise) {
      catalogPromise = fetch("/costamesa/market-catalog.json", { headers: { Accept: "application/json" } }).then((res) => {
        if (!res.ok) throw new Error("catalog");
        return res.json();
      });
    }
    return catalogPromise;
  }

  function norm(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function zipOf(value) {
    const match = String(value || "").match(/\b(\d{5})\b/);
    return match ? match[1] : "";
  }

  function matchMarket(data, input) {
    const cityName = norm(input.city);
    const neighborhoodName = norm(input.neighborhoodName);
    const zip = zipOf(input.zip || input.address);
    const haystack = norm([input.address, input.neighborhoodName, input.city, input.zip].filter(Boolean).join(" "));
    const cities = data.cities || [];
    const markets = data.markets || [];
    let city = cities.find((item) => norm(item.name) === cityName) || null;
    if (!city && zip) {
      const zipCities = cities.filter((item) => (item.zips || []).includes(zip));
      if (zipCities.length === 1) city = zipCities[0];
    }
    const inCity = city ? markets.filter((item) => item.cityId === city.id) : markets;
    let market = null;
    if (neighborhoodName) {
      market = inCity.find((item) => norm(item.name) === neighborhoodName || (item.aliases || []).some((alias) => norm(alias) === neighborhoodName)) || null;
    }
    if (!market && haystack) {
      const named = inCity
        .filter((item) => item.kind === "neighborhood")
        .filter((item) => [item.name].concat(item.aliases || []).map(norm).filter((name) => name.length > 3).some((name) => haystack.includes(name)))
        .sort((a, b) => norm(b.name).length - norm(a.name).length);
      if (named.length) market = named[0];
    }
    if (!market && zip) {
      const zipMarkets = inCity.filter((item) => item.kind === "neighborhood" && (item.zips || []).includes(zip));
      if (zipMarkets.length === 1) market = zipMarkets[0];
    }
    if (!market && city) market = markets.find((item) => item.id === city.id) || null;
    return {
      id: market ? market.id : "",
      name: market ? market.name : "",
      city: market ? market.city : (city ? city.name : String(input.city || "").trim()),
      path: market ? market.path : (city ? city.path : ""),
      zip: zip,
      neighborhoodName: market && market.kind === "neighborhood" ? market.name : String(input.neighborhoodName || "").trim(),
    };
  }

  function field(form, name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function setValue(form, name, value) {
    const input = field(form, name);
    if (input) input.value = value || "";
  }

  function showMatch(form, match) {
    const box = form.querySelector("[data-address-match]");
    if (!box) return;
    if (!match.city && !match.zip && !match.name) {
      box.hidden = true;
      box.textContent = "";
      return;
    }
    const bits = [];
    if (match.neighborhoodName) bits.push(match.neighborhoodName);
    if (match.city) bits.push(match.city);
    if (match.zip) bits.push(match.zip);
    box.hidden = false;
    box.textContent = "Market: " + bits.join(" · ");
  }

  function applyMatch(form, input) {
    return catalog().then((data) => {
      const match = matchMarket(data, input);
      if (match.id) setValue(form, "neighborhood", match.id);
      setValue(form, "city", match.city || input.city || "");
      setValue(form, "zip", match.zip || input.zip || "");
      setValue(form, "market", match.name || match.city || "");
      setValue(form, "market_path", match.path || "");
      setValue(form, "neighborhood_name", match.neighborhoodName || "");
      showMatch(form, match);
      return match;
    }).catch(() => null);
  }

  function showFallback(form) {
    const fallback = form.querySelector("[data-address-fallback]");
    if (!fallback) return;
    fallback.hidden = false;
    fallback.querySelectorAll("input").forEach((input) => {
      input.required = true;
    });
  }

  function component(place, type, shortName) {
    const found = (place.address_components || []).find((item) => (item.types || []).includes(type));
    if (!found) return "";
    return shortName ? found.short_name : found.long_name;
  }

  function bindForm(form) {
    const address = field(form, "address");
    if (!address) return;
    address.setAttribute("autocomplete", "street-address");
    address.setAttribute("placeholder", "Start typing the street address");

    form.addEventListener("submit", () => {
      const fallback = form.querySelector("[data-address-fallback]");
      if (fallback && !fallback.hidden) {
        const city = field(form, "city_manual");
        const zip = field(form, "zip_manual");
        applyMatch(form, {
          address: address.value,
          city: city ? city.value : "",
          zip: zip ? zip.value : "",
        });
      }
    }, true);

    const next = form.querySelector("[data-next]");
    if (next) {
      next.addEventListener("click", () => {
        const fallback = form.querySelector("[data-address-fallback]");
        if (!fallback || fallback.hidden) return;
        const city = field(form, "city_manual");
        const zip = field(form, "zip_manual");
        applyMatch(form, {
          address: address.value,
          city: city ? city.value : "",
          zip: zip ? zip.value : "",
        });
      }, true);
    }
  }

  function enablePlaces() {
    if (!window.google || !google.maps || !google.maps.places) {
      forms.forEach(showFallback);
      return;
    }
    const bounds = new google.maps.LatLngBounds(
      { lat: OC_BOUNDS.south, lng: OC_BOUNDS.west },
      { lat: OC_BOUNDS.north, lng: OC_BOUNDS.east },
    );
    forms.forEach((form) => {
      const address = field(form, "address");
      if (!address) return;
      const autocomplete = new google.maps.places.Autocomplete(address, {
        bounds,
        strictBounds: false,
        componentRestrictions: { country: "us" },
        fields: ["address_components", "formatted_address", "geometry"],
        types: ["address"],
      });
      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place || !place.address_components) {
          showFallback(form);
          return;
        }
        if (place.formatted_address) address.value = place.formatted_address;
        const city = component(place, "locality") || component(place, "sublocality") || component(place, "administrative_area_level_3");
        const neighborhoodName = component(place, "neighborhood") || component(place, "sublocality_level_1");
        const zip = component(place, "postal_code");
        applyMatch(form, {
          address: address.value,
          city,
          neighborhoodName,
          zip,
        });
      });
    });
  }

  forms.forEach(bindForm);

  window.propertyTrueAddress = {
    async prepare(form) {
      const address = field(form, "address");
      const fallback = form.querySelector("[data-address-fallback]");
      const cityManual = field(form, "city_manual");
      const zipManual = field(form, "zip_manual");
      const useManual = fallback && !fallback.hidden;
      return applyMatch(form, {
        address: address ? address.value : "",
        city: useManual && cityManual ? cityManual.value : (field(form, "city") || {}).value,
        zip: useManual && zipManual ? zipManual.value : (field(form, "zip") || {}).value,
        neighborhoodName: (field(form, "neighborhood_name") || {}).value,
      });
    },
  };

  fetch("/api/maps-config", { headers: { Accept: "application/json" } })
    .then((res) => res.json())
    .then((config) => {
      if (!config || !config.configured || !config.key) {
        forms.forEach(showFallback);
        return;
      }
      window.propertyTruePlacesReady = enablePlaces;
      const script = document.createElement("script");
      script.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(config.key) + "&libraries=places&callback=propertyTruePlacesReady";
      script.async = true;
      script.onerror = () => forms.forEach(showFallback);
      document.head.appendChild(script);
      window.setTimeout(() => {
        if (!window.google || !google.maps || !google.maps.places) forms.forEach(showFallback);
      }, 8000);
    })
    .catch(() => forms.forEach(showFallback));
})();
