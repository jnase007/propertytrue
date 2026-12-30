(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".home-hero");
  if (!hero) return;

  document.documentElement.classList.add("home-scroll");

  const syncChrome = () => {
    const bar = document.querySelector(".latest-offering-bar");
    const header = document.querySelector(".site-header");
    const mobile = window.matchMedia("(max-width: 720px)").matches;
    let chrome = 0;
    if (bar) chrome = Math.max(chrome, bar.getBoundingClientRect().height);
    if (header && (!mobile || window.scrollY < 24)) {
      chrome += header.getBoundingClientRect().height;
    } else if (header && mobile) {
      // After the first scroll the offering bar covers the header on small screens.
      chrome = Math.max(chrome, bar ? bar.getBoundingClientRect().height : 0);
    }
    const next = Math.round(chrome) + "px";
    if (document.documentElement.style.getPropertyValue("--home-chrome") !== next) {
      document.documentElement.style.setProperty("--home-chrome", next);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
  };
  syncChrome();
  window.addEventListener("resize", syncChrome);
  window.addEventListener("scroll", syncChrome, { passive: true });

  const tower = hero.querySelector(".mf-tower");
  const floors = Array.prototype.slice.call(hero.querySelectorAll(".mf-floor"));
  const chips = Array.prototype.slice.call(hero.querySelectorAll(".mf-floor-list li"));
  const floorName = document.getElementById("mfFloorName");
  const floorNote = document.getElementById("mfFloorNote");
  const assets = hero.querySelector(".mf-assets");
  const cue = hero.querySelector(".home-scroll-cue");
  const bar = hero.querySelector(".home-hero-progress span");
  const sky = hero.querySelector(".mf-sky");

  const floorCopy = [
    { name: "Parking", note: "Ground level, under the residences." },
    { name: "Pool courtyard", note: "Shared water court at the base of the building." },
    { name: "Fitness", note: "A resident fitness floor." },
    { name: "Coworking lounge", note: "A shared lounge for work between residences." },
    { name: "Studio", note: "Studio residences." },
    { name: "1 bedroom", note: "One-bedroom residences." },
    { name: "2 bedroom", note: "Two-bedroom residences." },
    { name: "Penthouse", note: "The top residence floor." },
    { name: "Rooftop deck", note: "Open deck above the penthouse." },
  ];

  const setChip = (index, lit, current) => {
    const chip = chips[index];
    if (!chip) return;
    chip.classList.toggle("is-lit", lit);
    chip.classList.toggle("is-current", current);
  };

  const setHero = (p) => {
    const progress = Math.max(0, Math.min(1, p));
    const rise = Math.max(0, Math.min(1, progress / 0.16));
    if (tower) tower.style.setProperty("--rise", String(0.34 + rise * 0.66));

    // Floors light from the ground up after the building has risen.
    const litProgress = Math.max(0, Math.min(1, (progress - 0.12) / 0.78));
    const litCount = Math.min(9, Math.floor(litProgress * 9 + 0.001));
    const current = Math.max(0, Math.min(8, litCount === 0 ? 0 : litCount - 1));

    floors.forEach((floor) => {
      const n = Number(floor.getAttribute("data-floor"));
      const lit = litCount >= n;
      floor.classList.toggle("is-lit", lit);
      floor.classList.toggle("is-current", litCount > 0 && litCount < 9 && n === litCount);
    });
    if (tower) tower.classList.toggle("is-roof", litCount >= 9);

    chips.forEach((_, i) => setChip(i, litCount >= i + 1, litCount > 0 && i === current));

    const copy = floorCopy[current];
    if (floorName && copy) floorName.textContent = litCount >= 9 ? "Rooftop deck" : copy.name;
    if (floorNote && copy) {
      floorNote.textContent = litCount === 0
        ? "Scroll to light each floor."
        : (litCount >= 9 ? floorCopy[8].note : copy.note);
    }

    if (cue) cue.style.opacity = String(Math.max(0, 1 - progress / 0.14));
    if (assets) {
      const show = Math.max(0, Math.min(1, (progress - 0.78) / 0.12));
      assets.style.opacity = String(show);
      hero.classList.toggle("is-assets", show > 0.45);
    }
    if (bar) bar.style.width = progress * 100 + "%";
  };

  const showStaticBuilding = () => {
    if (tower) {
      tower.style.setProperty("--rise", "1");
      tower.classList.add("is-roof");
    }
    floors.forEach((floor) => {
      floor.classList.add("is-lit");
      floor.classList.remove("is-current");
    });
    chips.forEach((chip) => {
      chip.classList.add("is-lit");
      chip.classList.remove("is-current");
    });
    if (floorName) floorName.textContent = "Rooftop deck";
    if (floorNote) floorNote.textContent = "Residences and amenities, shown together.";
    if (assets) assets.style.opacity = "1";
  };

  if (reduce) showStaticBuilding();
  else setHero(0);

  const startSky = () => {
    if (!sky || !sky.getContext) return;
    const ctx = sky.getContext("2d");
    const mobile = window.matchMedia("(max-width: 700px)").matches;
    const count = reduce ? 28 : (mobile ? 26 : 54);
    let stars = [];
    let raf = 0;
    let running = false;

    const resize = () => {
      const rect = sky.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      sky.width = Math.max(1, Math.round(rect.width * dpr));
      sky.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        r: Math.random() * 1.3 + 0.3,
        a: Math.random() * 0.55 + 0.2,
        s: Math.random() * 0.18 + 0.04,
        teal: Math.random() > 0.72,
      }));
    };

    const draw = () => {
      const w = sky.clientWidth;
      const h = sky.clientHeight;
      ctx.clearRect(0, 0, w, h);
      stars.forEach((star) => {
        if (!reduce) {
          star.y -= star.s;
          if (star.y < -2) star.y = h + 2;
        }
        ctx.beginPath();
        ctx.fillStyle = star.teal
          ? "rgba(125, 255, 228," + star.a + ")"
          : "rgba(226, 236, 255," + star.a + ")";
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      });
      if (!reduce && running) raf = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", () => {
      resize();
      if (reduce) draw();
    });

    if (!reduce && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        const on = entries.some((entry) => entry.isIntersecting);
        if (on && !running) {
          running = true;
          draw();
        } else if (!on && running) {
          running = false;
          cancelAnimationFrame(raf);
        }
      }, { threshold: 0.05 });
      io.observe(hero);
    } else if (!reduce) {
      running = true;
      draw();
    }
  };
  startSky();

  const canAnimate = !reduce && window.gsap && window.ScrollTrigger;
  let lenis = null;

  if (canAnimate) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.35,
      onUpdate: (self) => setHero(self.progress),
    });
    setHero(0);

    const paths = document.querySelector(".home-paths");
    if (paths && window.matchMedia("(min-width: 901px)").matches) {
      const cards = paths.querySelectorAll(".home-path");
      gsap.set(cards[0], { x: -72 });
      gsap.set(cards[1], { x: 72 });
      gsap.timeline({
        scrollTrigger: {
          trigger: paths,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.4,
        },
      })
        .to(cards[0], { x: 0, ease: "none" }, 0)
        .to(cards[1], { x: 0, ease: "none" }, 0.08);
    }

    document.querySelectorAll(".reveal-line").forEach((line, i) => {
      gsap.from(line, {
        y: 28,
        opacity: 0,
        duration: 0.8,
        delay: i * 0.04,
        ease: "power3.out",
        scrollTrigger: { trigger: line, start: "top 88%" },
      });
    });

    const cta = document.querySelector(".home-cta-band");
    if (cta) {
      gsap.from(cta, {
        y: 28,
        ease: "none",
        scrollTrigger: { trigger: cta, start: "top 94%", end: "top 70%", scrub: 0.4 },
      });
    }
  }

  // Count up only labeled figures already published on this site.
  const counts = document.querySelectorAll("[data-count]");
  const runCount = (el) => {
    const target = Number(el.getAttribute("data-count"));
    const prefix = el.getAttribute("data-prefix") || "";
    const suffix = el.getAttribute("data-suffix") || "";
    const decimals = Number(el.getAttribute("data-decimals") || "0");
    if (!Number.isFinite(target)) return;
    if (reduce) {
      el.textContent = prefix + target.toFixed(decimals) + suffix;
      return;
    }
    const start = performance.now();
    const dur = 1100;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = prefix + target.toFixed(decimals) + suffix;
    };
    requestAnimationFrame(tick);
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCount(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    counts.forEach((el) => io.observe(el));
  } else {
    counts.forEach(runCount);
  }

  // Orange County map from Census cartographic boundaries.
  const mapRoot = document.getElementById("ocMap");
  const label = document.getElementById("ocMapLabel");
  if (!mapRoot) return;

  fetch("/assets/home/oc-markets.json")
    .then((res) => res.json())
    .then((data) => {
      mapRoot.setAttribute("viewBox", data.viewBox);
      const ns = "http://www.w3.org/2000/svg";
      const county = document.createElementNS(ns, "path");
      county.setAttribute("d", data.county.d);
      county.setAttribute("class", "county");
      mapRoot.appendChild(county);

      const show = (name) => {
        if (!label) return;
        label.textContent = name || "";
        label.classList.toggle("is-on", Boolean(name));
      };

      data.cities.forEach((city) => {
        const a = document.createElementNS(ns, "a");
        a.setAttribute("href", city.href);
        a.setAttribute("aria-label", city.name + " market guide");
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", city.d);
        a.appendChild(path);
        a.addEventListener("mouseenter", () => show(city.name));
        a.addEventListener("focus", () => show(city.name));
        a.addEventListener("mouseleave", () => show(""));
        a.addEventListener("blur", () => show(""));
        mapRoot.appendChild(a);
      });

      if (label) mapRoot.appendChild(label);

      if (!reduce && window.gsap && window.ScrollTrigger) {
        const paths = mapRoot.querySelectorAll("a path");
        paths.forEach((path) => {
          const len = path.getTotalLength();
          path.style.strokeDasharray = String(len);
          path.style.strokeDashoffset = String(len);
        });
        gsap.to(paths, {
          strokeDashoffset: 0,
          duration: 1.1,
          stagger: 0.015,
          ease: "power2.out",
          scrollTrigger: { trigger: mapRoot, start: "top 78%" },
        });
      }
    })
    .catch(() => {
      mapRoot.setAttribute("aria-label", "Orange County map unavailable. Use the market list.");
    });
})();
