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

  const day = hero.querySelector(".home-hero-day");
  const night = hero.querySelector(".home-hero-night");
  const copy = hero.querySelector(".home-hero-copy");
  const arrive = hero.querySelector(".home-hero-arrive");
  const cue = hero.querySelector(".home-scroll-cue");
  const bar = hero.querySelector(".home-hero-progress span");

  const setHero = (p) => {
    const progress = Math.max(0, Math.min(1, p));
    const zoom = 1.08 + progress * 0.22;
    const shift = progress * -3.2;
    if (day) day.style.transform = "scale(" + zoom + ") translate3d(" + shift + "%, " + progress * -1.4 + "%, 0)";
    if (night) {
      night.style.transform = "scale(" + zoom + ") translate3d(" + shift + "%, " + progress * -1.4 + "%, 0)";
      night.style.opacity = String(Math.max(0, Math.min(1, (progress - 0.28) / 0.42)));
    }
    if (copy) {
      const fade = Math.max(0, 1 - progress / 0.28);
      copy.style.opacity = String(fade);
      copy.style.transform = "translate3d(0, " + (1 - fade) * 28 + "px, 0)";
      copy.style.pointerEvents = fade < 0.15 ? "none" : "auto";
    }
    if (cue) cue.style.opacity = String(Math.max(0, 1 - progress / 0.18));
    if (arrive) {
      const show = Math.max(0, Math.min(1, (progress - 0.72) / 0.16));
      arrive.style.opacity = String(show);
      arrive.style.pointerEvents = show > 0.6 ? "auto" : "none";
    }
    if (bar) bar.style.width = progress * 100 + "%";
  };

  if (reduce) {
    if (copy) {
      copy.style.opacity = "1";
      copy.style.pointerEvents = "auto";
      copy.style.transform = "none";
    }
    if (day) day.style.transform = "none";
    if (night) {
      night.style.transform = "none";
      night.style.opacity = "0";
    }
  }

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
