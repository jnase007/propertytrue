(function () {
  const path = location.pathname;
  let previewPrefix = "";
  if (path === "/costamesa/mesa-verde" || path.startsWith("/costamesa/mesa-verde/")) {
    previewPrefix = "/costamesa/mesa-verde";
  } else if (path === "/re" || path.startsWith("/re/")) {
    const rest = path === "/re" ? "" : path.slice(3);
    const first = rest.split("/").filter(Boolean)[0];
    const sites = ["eastside", "mesaverde", "westside", "southcoastmetro", "sobeca", "collegepark"];
    previewPrefix = first && sites.includes(first) ? "/re/" + first : "/re";
  }
  if (previewPrefix) {
    document.querySelectorAll('a[href^="/"]').forEach((anchor) => {
      const href = anchor.getAttribute("href") || "";
      if (
        href.startsWith("/re") ||
        href.startsWith("/costamesa/") ||
        href.startsWith("/assets/") ||
        href.startsWith("/privacy") ||
        href.startsWith("/admin")
      ) {
        return;
      }
      anchor.setAttribute("href", previewPrefix + href);
    });
    document.querySelectorAll('a[href^="https://"]').forEach((anchor) => {
      const href = anchor.getAttribute("href") || "";
      const map = {
        "https://re.propertytrue.com": "/re",
        "https://eastside.propertytrue.com": "/re/eastside",
        "https://mesaverde.propertytrue.com": "/re/mesaverde",
        "https://westside.propertytrue.com": "/re/westside",
        "https://southcoastmetro.propertytrue.com": "/re/southcoastmetro",
        "https://sobeca.propertytrue.com": "/re/sobeca",
        "https://collegepark.propertytrue.com": "/re/collegepark",
      };
      for (const [origin, local] of Object.entries(map)) {
        if (href === origin || href === origin + "/") {
          anchor.setAttribute("href", local + "/");
        } else if (href.startsWith(origin + "/")) {
          anchor.setAttribute("href", local + href.slice(origin.length));
        }
      }
    });
  }

  const hoodsBtn = document.querySelector(".cm-hoods-btn");
  const hoodsMenu = document.getElementById("cmHoodsMenu");
  if (hoodsBtn && hoodsMenu) {
    hoodsBtn.addEventListener("click", () => {
      const open = hoodsMenu.hasAttribute("hidden");
      hoodsMenu.toggleAttribute("hidden", !open);
      hoodsBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".cm-hoods")) {
        hoodsMenu.setAttribute("hidden", "");
        hoodsBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  const menuBtn = document.getElementById("cmMenuBtn");
  const drawer = document.getElementById("cmDrawer");
  const closeBtn = document.getElementById("cmDrawerClose");
  const setMenu = (open) => {
    if (!drawer || !menuBtn) return;
    drawer.classList.toggle("open", open);
    document.body.classList.toggle("cm-menu-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  };
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => setMenu(!drawer.classList.contains("open")));
    if (closeBtn) closeBtn.addEventListener("click", () => setMenu(false));
    drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setMenu(false);
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const hero = document.querySelector("[data-day-night-hero]");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (hero && !reduce) {
    const day = hero.querySelector(".cm-hero-day");
    const night = hero.querySelector(".cm-hero-night");
    const paint = () => {
      const rect = hero.getBoundingClientRect();
      const span = Math.max(1, hero.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / span));
      hero.style.setProperty("--night", String(progress));
      if (day) day.style.transform = "translate3d(0, " + progress * 28 + "px, 0) scale(1.04)";
      if (night) night.style.transform = "translate3d(0, " + progress * 12 + "px, 0) scale(1.06)";
    };
    paint();
    window.addEventListener("scroll", paint, { passive: true });
    window.addEventListener("resize", paint);
  }

  document.querySelectorAll("form[data-cm-form]").forEach((form) => {
    const success = form.querySelector("[data-cm-success]");
    const errorEl = form.querySelector("[data-cm-error]");
    const submitBtn = form.querySelector("button[type='submit']");
    const original = submitBtn ? submitBtn.textContent : "";
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (success) success.classList.add("hidden");
      if (errorEl) errorEl.classList.add("hidden");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }
      try {
        const res = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error("bad status");
        const data = await res.json();
        const accepted = data && (data.success === true || data.success === "true");
        if (!accepted) throw new Error("not accepted");
        if (success) success.classList.remove("hidden");
        form.reset();
      } catch (err) {
        if (errorEl) errorEl.classList.remove("hidden");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = original;
        }
      }
    });
  });
})();
