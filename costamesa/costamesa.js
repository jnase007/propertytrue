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
      if (
        href.startsWith("/re") ||
        href === "/costamesa" ||
        href.startsWith("/costamesa/") ||
        href.startsWith("/costamesa#") ||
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
    const closeMenuSoon = () => {
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => setOpen(false), 180);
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
      here.textContent = label && label !== place ? (compact ? label : place + " · " + label) : place;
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
