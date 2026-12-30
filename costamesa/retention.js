(function () {
  const track = (name, params) => {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  };

  document.querySelectorAll("#local-data").forEach((root) => {
    const buttons = [...root.querySelectorAll("[data-tab]")];
    const panels = [...root.querySelectorAll("[data-panel]")];
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        buttons.forEach((item) => item.setAttribute("aria-selected", item === button ? "true" : "false"));
        panels.forEach((panel) => {
          panel.hidden = panel.getAttribute("data-panel") !== button.getAttribute("data-tab");
        });
        track("local_tab", { tab: button.getAttribute("data-tab") });
      });
    });
  });

  const compare = document.querySelector("[data-compare]");
  if (compare) {
    compare.querySelectorAll("input").forEach((input) => {
      input.addEventListener("change", () => {
        const on = input.checked;
        compare.querySelectorAll(`[data-compare-row="${input.value}"]`).forEach((row) => {
          row.hidden = !on;
        });
        track("compare_toggle", { neighborhood: input.value, on });
      });
    });
  }

  const lookup = document.querySelector("[data-lookup]");
  if (lookup) {
    lookup.addEventListener("submit", (event) => {
      event.preventDefault();
      const address = String(new FormData(lookup).get("address") || "").trim();
      const out = lookup.querySelector("[data-lookup-out]");
      if (!address) {
        out.textContent = "Enter a street address. School assignment and drive time are address facts.";
        return;
      }
      const school = lookup.getAttribute("data-school-url");
      const dest = lookup.getAttribute("data-commute") || "John Wayne Airport";
      out.innerHTML = `Confirm schools for this address with the <a href="${school}">district locator</a>. Open <a href="https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(address)}&destination=${encodeURIComponent(dest)}">directions to ${dest}</a>. This page does not calculate a drive time.`;
      track("lookup_submit", { kind: "school_commute" });
    });
  }

  const quiz = document.querySelector("[data-quiz]");
  if (quiz) {
    quiz.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(quiz);
      const housing = data.get("housing");
      const cards = [...quiz.querySelectorAll("[data-quiz-card]")];
      let best = cards[0];
      cards.forEach((card) => {
        const match = !housing || housing === "any" || (card.getAttribute("data-housing") || "").toLowerCase().includes(String(housing));
        card.hidden = !match;
        if (match) best = card;
      });
      const out = quiz.querySelector("[data-quiz-out]");
      out.textContent = best
        ? `A closer housing match on this guide is ${best.getAttribute("data-name")}. This is a housing filter, not a recommendation about who should live where.`
        : "No neighborhood on this guide matches that housing filter.";
      track("quiz_submit", { housing: String(housing || "") });
    });
  }

  document.querySelectorAll("form[data-tool], form[data-cm-form]").forEach((form) => {
    form.addEventListener("focusin", () => track("form_start", { form: form.getAttribute("data-tool") || form.getAttribute("data-cm-form") || "form" }), { once: true });
    form.addEventListener("submit", () => track("tool_use", { form: form.getAttribute("data-tool") || "alert" }));
  });

  const marks = [25, 50, 75, 100];
  const seen = new Set();
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    const pct = Math.round((window.scrollY / max) * 100);
    marks.forEach((mark) => {
      if (pct >= mark && !seen.has(mark)) {
        seen.add(mark);
        track("scroll_depth", { percent: mark });
      }
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  const exit = document.querySelector("[data-exit]");
  if (exit) {
    let shown = false;
    const open = () => {
      if (shown || sessionStorage.getItem("pt-exit") === "1") return;
      shown = true;
      sessionStorage.setItem("pt-exit", "1");
      exit.hidden = false;
      track("exit_offer", {});
    };
    document.addEventListener("mouseout", (event) => {
      if (!event.relatedTarget && event.clientY <= 0) open();
    });
    exit.querySelector("[data-exit-close]")?.addEventListener("click", () => {
      exit.hidden = true;
    });
  }
})();
