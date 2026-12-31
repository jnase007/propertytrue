(function () {
  const path = location.pathname;
  let previewPrefix = "";
  const livePaths = ["/costamesa/mesa-verde", "/costamesa/eastside", "/costamesa/westside", "/costamesa/south-coast-metro", "/costamesa/sobeca", "/costamesa/college-park"];
  const livePath = livePaths.find((prefix) => path === prefix || path.startsWith(prefix + "/"));
  if (livePath) {
    previewPrefix = livePath;
  } else if (path === "/re" || path.startsWith("/re/")) {
    const rest = path === "/re" ? "" : path.slice(3);
    const first = rest.split("/").filter(Boolean)[0];
    const sites = ["eastside", "mesaverde", "westside", "southcoastmetro", "sobeca", "collegepark"];
    previewPrefix = first && sites.includes(first) ? "/re/" + first : "/re";
  }
  if (previewPrefix) {
    document.querySelectorAll('a[href^="/"]').forEach((anchor) => {
      const href = anchor.getAttribute("href") || "";
      const local = /^\/(tools|news|guides|homes|pockets|westside-bluffs|wimbledon-village)(\/|$|#|\?)/.test(href);
      if (!local) return;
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

  const hoods = document.querySelector(".cm-hoods");
  const hoodsBtn = document.querySelector(".cm-hoods-btn");
  const hoodsMenu = document.getElementById("cmHoodsMenu");
  if (hoods && hoodsBtn && hoodsMenu) {
    let closeTimer = 0;
    const setOpen = (open) => {
      hoodsMenu.toggleAttribute("hidden", !open);
      hoodsBtn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    const openMenu = () => {
      window.clearTimeout(closeTimer);
      setOpen(true);
    };
    let hoodsScrolling = false;
    let hoodsScrollTimer = 0;
    window.addEventListener("scroll", () => {
      hoodsScrolling = true;
      window.clearTimeout(hoodsScrollTimer);
      hoodsScrollTimer = window.setTimeout(() => {
        hoodsScrolling = false;
      }, 320);
    }, { passive: true });
    const closeMenuSoon = () => {
      if (pinned || hoodsScrolling) return;
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => {
        if (!pinned && !hoods.matches(":hover") && !hoods.contains(document.activeElement)) setOpen(false);
      }, 280);
    };
    const hoverOk = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let pinned = false;
    hoodsBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (hoodsMenu.hasAttribute("hidden")) {
        pinned = true;
        setOpen(true);
        return;
      }
      if (!pinned) {
        pinned = true;
        return;
      }
      pinned = false;
      setOpen(false);
    });
    if (hoverOk) {
      hoods.addEventListener("mouseenter", openMenu);
      hoods.addEventListener("mouseleave", () => {
        if (!pinned) closeMenuSoon();
      });
    }
    hoods.addEventListener("focusin", openMenu);
    hoods.addEventListener("focusout", (event) => {
      if (!hoods.contains(event.relatedTarget)) closeMenuSoon();
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".cm-hoods")) {
        pinned = false;
        setOpen(false);
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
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

  const here = document.querySelector("[data-here-section]");
  if (here) {
    const place = here.getAttribute("data-here-place") || here.textContent || "";
    const sections = Array.from(document.querySelectorAll("main [data-section]"));
    const tocLinks = Array.from(document.querySelectorAll(".cm-toc a[href^='#']"));
    const setSection = (label, id) => {
      const compact = window.matchMedia && window.matchMedia("(max-width: 759px)").matches;
      here.textContent = label ? (compact ? label : place + " · " + label) : "Overview";
      tocLinks.forEach((link) => {
        const on = id && link.getAttribute("href") === "#" + id;
        link.classList.toggle("is-active", Boolean(on));
        if (on) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };
    if (sections.length) {
      let ticking = false;
      const update = () => {
        ticking = false;
        const header = document.querySelector(".cm-header");
        const bar = document.querySelector(".cm-here");
        const marker = (header ? header.getBoundingClientRect().bottom : 84) + (bar ? bar.getBoundingClientRect().height : 44) + 12;
        let current = null;
        sections.forEach((node) => {
          if (node.getBoundingClientRect().top - marker <= 0) current = node;
        });
        if (!current) {
          setSection("", "");
          return;
        }
        setSection(current.getAttribute("data-section") || "", current.id || "");
      };
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
      };
      update();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    }
  }

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
  const footerCols = document.querySelectorAll(".site-footer .footer-col");
  const syncFooter = () => {
    const desktop = window.matchMedia("(min-width: 761px)").matches;
    footerCols.forEach((col) => {
      if (desktop) col.setAttribute("open", "");
      else col.removeAttribute("open");
    });
  };
  if (footerCols.length) {
    syncFooter();
    window.addEventListener("resize", syncFooter);
  }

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

  const money = (value) => "$" + Math.round(Number(value) || 0).toLocaleString("en-US");
  document.querySelectorAll("form[data-tool]").forEach((form) => {
    const errorEl = form.querySelector("[data-cm-error]");
    const success = form.querySelector("[data-cm-success]");
    const showError = (message) => {
      if (!errorEl) return;
      errorEl.textContent = message || "Something went wrong. Email justin@brandastic.com.";
      errorEl.classList.remove("hidden");
    };
    const step1 = form.querySelector('[data-step="1"]');
    const step2 = form.querySelector('[data-step="2"]');
    const nextBtn = form.querySelector("[data-next]");
    const backBtn = form.querySelector("[data-back]");
    if (nextBtn && step1 && step2) {
      nextBtn.addEventListener("click", () => {
        const required = Array.from(step1.querySelectorAll("[required]"));
        const missing = required.find((field) => !String(field.value || "").trim());
        if (missing) {
          missing.focus();
          showError("Fill in the home details before continuing.");
          return;
        }
        if (errorEl) errorEl.classList.add("hidden");
        step1.hidden = true;
        step2.hidden = false;
      });
    }
    if (backBtn && step1 && step2) {
      backBtn.addEventListener("click", () => {
        step2.hidden = true;
        step1.hidden = false;
      });
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (errorEl) errorEl.classList.add("hidden");
      if (success) success.classList.add("hidden");
      if (window.propertyTrueAddress && form.querySelector('[name="address"]')) {
        await window.propertyTrueAddress.prepare(form);
      }
      const data = new FormData(form);
      const payload = Object.fromEntries(data.entries());
      payload.renovations = data.getAll("renovations");
      if (form.dataset.tool === "off-market") {
        payload.neighborhoods = data.getAll("neighborhoods");
      }
      const endpoint = form.dataset.tool === "home-value"
        ? "/api/costamesa-home-value"
        : form.dataset.tool === "equity-report"
          ? "/api/costamesa-equity-report"
          : "/api/costamesa-off-market";
      const submitBtn = form.querySelector("button[type='submit']");
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "bad status");
        const lead = new FormData();
        lead.set("_subject", "PropertyTrue " + (document.body.dataset.site === "irvine" ? "Irvine" : "Costa Mesa") + " — " + form.dataset.tool);
        lead.set("_template", "table");
        lead.set("_captcha", "false");
        lead.set("form_type", form.dataset.tool);
        Object.entries(payload).forEach(([key, value]) => lead.set(key, Array.isArray(value) ? value.join(", ") : String(value ?? "")));
        if (window.propertyTrueLead) {
          window.propertyTrueLead.redirect(form);
          return;
        }
        if (form.dataset.tool === "home-value") {
          const box = form.querySelector("[data-estimate]");
          const comps = (result.comps || []).map((comp) => `<li>${comp.beds ?? "—"} beds · ${comp.baths ?? "—"} baths · ${comp.sqft ?? "—"} sq ft · ${comp.price ? money(comp.price) : "price not listed"}${comp.distance != null ? " · " + comp.distance + " mi" : ""}</li>`).join("");
          box.innerHTML = `<p class="cm-kicker">${result.sourceLabel || "Automated estimate"}</p><p class="cm-estimate-range">${money(result.low)} to ${money(result.high)}</p><p>Midpoint ${money(result.mid)}. ${result.summary || ""}</p>${comps ? `<ul class="cm-list">${comps}</ul>` : ""}<p class="cm-fine">${result.disclaimer || ""}</p>`;
          box.classList.remove("hidden");
          if (step2) step2.hidden = true;
        } else if (success) {
          success.textContent = form.dataset.tool === "equity-report"
            ? (result.emailed ? "Signup saved. Check your email for the first report." : "Signup saved and sent to Justin. The monthly chart email starts after email sending is connected.")
            : "Received. We will follow up by email.";
          success.classList.remove("hidden");
          form.reset();
        }
      } catch (err) {
        showError(err.message);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  });

  document.querySelectorAll("form label").forEach((label, index) => {
    if (label.htmlFor) return;
    const field = label.parentElement && label.parentElement.querySelector("input, select, textarea");
    if (!field || field.type === "hidden" || field.name === "_honey") return;
    if (!field.id) field.id = "cm-field-" + index + "-" + (field.name || "input");
    label.htmlFor = field.id;
  });

  document.querySelectorAll("form[data-cm-form]").forEach((form) => {
    const success = form.querySelector("[data-cm-success]");
    const errorEl = form.querySelector("[data-cm-error]");
    const submitBtn = form.querySelector("button[type='submit']");
    const original = submitBtn ? submitBtn.textContent : "";
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (window.propertyTrueLead && window.propertyTrueLead.honeypotFilled(form)) return;
      if (success) success.classList.add("hidden");
      if (errorEl) errorEl.classList.add("hidden");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }
      try {
        if (window.propertyTrueAddress && form.querySelector('[name="address"]')) {
          await window.propertyTrueAddress.prepare(form);
        }
        const payload = Object.fromEntries(new FormData(form).entries());
        const res = await fetch(form.action || "/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "bad status");
        const accepted = data && (data.ok === true || data.success === true || data.success === "true");
        if (!accepted) throw new Error("not accepted");
        if (window.propertyTrueLead) {
          window.propertyTrueLead.redirect(form);
          return;
        }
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
