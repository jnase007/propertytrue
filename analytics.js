(function () {
  const MEASUREMENT_ID = "G-XVB77V9250";
  const TOOLS = new Set(["home-value", "equity-report", "off-market"]);

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }

  const track = (name, params) => {
    window.gtag("event", name, params || {});
  };

  const marketFromPath = () => {
    const site = document.body && document.body.getAttribute("data-site");
    if (site) return site;
    const part = (location.pathname.split("/").filter(Boolean)[0] || "home").toLowerCase();
    if (part.endsWith(".html") || part === "markets") return part === "markets" ? "markets" : "brand";
    return part;
  };

  const formName = (form) =>
    form.getAttribute("data-tool") ||
    form.getAttribute("data-cm-form") ||
    form.getAttribute("id") ||
    form.getAttribute("name") ||
    "form";

  if (!document.querySelector('script[src^="/forms.js"]')) {
    const forms = document.createElement("script");
    forms.src = "/forms.js?v=lead-1";
    document.head.appendChild(forms);
  }

  document.addEventListener(
    "submit",
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const name = formName(form);
      const market = marketFromPath();
      const leadForm =
        form.matches("form[data-cm-form], form[data-tool], #accessForm") ||
        Boolean(form.querySelector("[name='email']"));
      if (leadForm) {
        try {
          sessionStorage.setItem("pt-lead-submit", name);
        } catch (err) {
          /* thank-you page records the conversion */
        }
      }
      if (TOOLS.has(name)) {
        track("tool_use", { market, form_name: name, tool: name });
      }
    },
    true
  );

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a, button");
    if (!link) return;
    const href = link.getAttribute("href") || "";
    const market = marketFromPath();
    if (href.startsWith("tel:") || href.startsWith("mailto:")) {
      track("cta_click", {
        market,
        cta_type: href.startsWith("tel:") ? "phone" : "email",
        link_url: href,
      });
      return;
    }
    const primary =
      link.matches(".btn, .btn-gold, .cm-btn, .cm-hero-primary, .cm-cta-primary, .latest-offering-bar") ||
      Boolean(link.closest(".latest-offering-bar"));
    if (!primary) return;
    track("cta_click", {
      market,
      cta_type: "primary",
      link_text: (link.textContent || "").trim().slice(0, 80),
      link_url: href || location.pathname,
    });
  });
})();
