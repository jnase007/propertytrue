(function () {
  "use strict";

  var STAGES = [
    { id: "sourced", label: "Sourced" },
    { id: "underwriting", label: "Underwriting" },
    { id: "loi", label: "LOI" },
    { id: "diligence", label: "Due Diligence" },
    { id: "closing", label: "Closing" },
    { id: "owned", label: "Owned" },
  ];
  var PIPELINE_KEY = "pt-admin-pipeline-v1";
  var REVIEWS_KEY = "pt-admin-reviews-v1";
  var EXAMPLE_DEAL = {
    id: "ward-st-example",
    example: true,
    stage: "underwriting",
    address: "26674 Ward St, Highland CA",
    units: 20,
    price: 3450000,
    note: "Example deal · 6.55% cap rate",
  };

  var lastResult = null;

  function $(id) {
    return document.getElementById(id);
  }

  function money(n) {
    if (n == null || !isFinite(Number(n))) return "—";
    var value = Math.round(Number(n));
    return (value < 0 ? "-$" : "$") + Math.abs(value).toLocaleString();
  }

  function pct(n, digits) {
    if (n == null || !isFinite(Number(n))) return "—";
    return (Number(n) * 100).toFixed(digits == null ? 2 : digits) + "%";
  }

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function defaultPipeline() {
    return {
      sourced: [],
      underwriting: [EXAMPLE_DEAL],
      loi: [],
      diligence: [],
      closing: [],
      owned: [],
    };
  }

  function loadPipeline() {
    var stored = loadJson(PIPELINE_KEY, null);
    var pipeline = defaultPipeline();
    if (!stored || typeof stored !== "object") return pipeline;
    STAGES.forEach(function (stage) {
      pipeline[stage.id] = Array.isArray(stored[stage.id]) ? stored[stage.id] : [];
    });
    var hasExample = STAGES.some(function (stage) {
      return pipeline[stage.id].some(function (deal) {
        return deal && deal.id === EXAMPLE_DEAL.id;
      });
    });
    if (!hasExample) pipeline.underwriting.unshift(EXAMPLE_DEAL);
    return pipeline;
  }

  function showTab(id) {
    document.querySelectorAll(".admin-tab").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-tab") === id);
    });
    document.querySelectorAll(".admin-panel").forEach(function (panel) {
      panel.hidden = panel.id !== "panel-" + id;
    });
    if (id === "pipeline") paintPipeline();
    if (id === "review") paintSavedReviews();
    if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
  }

  function paintPipeline() {
    var pipeline = loadPipeline();
    $("pipelineBoard").innerHTML = STAGES.map(function (stage) {
      var cards = (pipeline[stage.id] || [])
        .map(function (deal) {
          return (
            '<article class="admin-deal">' +
            (deal.example ? '<div class="admin-pill">Example deal</div>' : "") +
            "<strong>" +
            escapeHtml(deal.address || "Untitled listing") +
            "</strong>" +
            "<p>" +
            (deal.units ? deal.units + " units · " : "") +
            (deal.price ? money(deal.price) + " purchase price" : "") +
            (deal.note ? "<br />" + escapeHtml(deal.note) : "") +
            "</p></article>"
          );
        })
        .join("");
      return (
        '<div class="admin-col"><h3>' +
        stage.label +
        " · " +
        (pipeline[stage.id] || []).length +
        " deals</h3>" +
        (cards || '<p class="admin-note">No deals in this stage.</p>') +
        "</div>"
      );
    }).join("");
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formInput() {
    var form = $("reviewForm");
    return {
      address: form.address.value,
      listingUrl: form.listingUrl.value,
      price: form.price.value,
      units: form.units.value,
      yearBuilt: form.yearBuilt.value,
      currentRentMonthly: form.currentRentMonthly.value,
      marketRentMonthly: form.marketRentMonthly.value,
      expenseMode: form.expenseMode.value,
      expensesAnnual: form.expensesAnnual.value,
      expenseRatioPct: form.expenseRatioPct.value,
      taxesAnnual: form.taxesAnnual.value,
      loanRate: form.loanRate.value,
      ltvPct: form.ltvPct.value,
    };
  }

  function paintReview(result) {
    lastResult = result;
    $("reviewSave").disabled = false;
    $("reviewPush").disabled = false;
    var rows = result.criteria
      .map(function (row) {
        return (
          "<tr><td>" +
          escapeHtml(row.label) +
          '</td><td class="' +
          (row.pass ? "admin-pass" : "admin-fail") +
          '">' +
          (row.pass ? "Pass" : "Fail") +
          "</td><td>" +
          escapeHtml(row.detail) +
          "</td></tr>"
        );
      })
      .join("");
    $("reviewResults").hidden = false;
    $("reviewResults").innerHTML =
      '<div class="admin-banner" style="margin-top:1rem;"><strong>Buy-box verdict: ' +
      (result.verdict === "pass" ? "Pass" : "Fail") +
      "</strong> on the core screens. GP income is shown against the yearly target.</div>" +
      '<div class="admin-grid-3">' +
      metric("Cap rate", result.capRate == null ? "—" : pct(result.capRate) + " cap rate") +
      metric("Year 1 NOI", money(result.noi) + " NOI") +
      metric("Year 1 DSCR", result.dscr == null ? "—" : result.dscr.toFixed(2) + "x DSCR") +
      metric("Year 1 cash flow", money(result.year1CashFlow) + " cash flow") +
      metric("LP IRR estimate", result.lpIrr == null ? "—" : pct(result.lpIrr) + " LP IRR") +
      metric(
        "LP equity multiple estimate",
        result.equityMultiple == null ? "—" : result.equityMultiple.toFixed(2) + "x equity multiple"
      ) +
      metric("Acquisition fee, 2% of price", money(result.acquisitionFee) + " acquisition fee") +
      metric("Year 1 asset management fee, 2% of EGI", money(result.assetMgmtFee) + " asset management fee") +
      metric("Year 1 GP sponsor economics", money(result.year1Gp) + " GP Year 1") +
      metric("Effective gross income", money(result.egi) + " EGI") +
      metric("Loan amount", money(result.loan) + " loan") +
      metric("Total equity required", money(result.equity) + " equity") +
      "</div>" +
      '<table class="admin-table" style="margin-top:1rem;"><thead><tr><th>Buy-box criterion</th><th>Result</th><th>What this counts</th></tr></thead><tbody>' +
      rows +
      "</tbody></table>";
  }

  function metric(label, value) {
    return (
      '<div class="admin-metric"><span>' +
      escapeHtml(label) +
      "</span><strong>" +
      escapeHtml(value) +
      "</strong></div>"
    );
  }

  function paintSavedReviews() {
    var reviews = loadJson(REVIEWS_KEY, []);
    if (!reviews.length) {
      $("savedReviews").innerHTML = '<p class="admin-note">No saved reviews in this browser yet.</p>';
      return;
    }
    $("savedReviews").innerHTML = reviews
      .map(function (item, index) {
        return (
          '<article class="admin-card" style="margin-top:0.6rem;"><h3>' +
          escapeHtml(item.address || "Saved listing") +
          "</h3><p>" +
          (item.units ? item.units + " units · " : "") +
          money(item.price) +
          " purchase price · verdict " +
          escapeHtml(item.verdict || "") +
          '</p><div class="admin-actions"><button type="button" class="btn btn-outline" data-load="' +
          index +
          '">Load</button><button type="button" class="btn btn-outline" data-push="' +
          index +
          '">Push to pipeline</button></div></article>'
        );
      })
      .join("");
  }

  function saveReview(result) {
    var reviews = loadJson(REVIEWS_KEY, []);
    reviews.unshift({
      savedAt: new Date().toISOString(),
      address: result.input.address,
      listingUrl: result.input.listingUrl,
      price: result.input.price,
      units: result.input.units,
      yearBuilt: result.input.yearBuilt,
      verdict: result.verdict,
      input: result.input,
    });
    saveJson(REVIEWS_KEY, reviews.slice(0, 40));
    paintSavedReviews();
  }

  function pushDeal(deal) {
    var pipeline = loadPipeline();
    pipeline.sourced = pipeline.sourced.filter(function (item) {
      return item.address !== deal.address;
    });
    pipeline.underwriting = pipeline.underwriting.filter(function (item) {
      return item.example || item.address !== deal.address;
    });
    pipeline.underwriting.push({
      id: "review-" + Date.now(),
      example: false,
      stage: "underwriting",
      address: deal.address,
      units: deal.units,
      price: deal.price,
      note: "Pushed from Review a Deal · verdict " + (deal.verdict || ""),
    });
    saveJson(PIPELINE_KEY, pipeline);
    showTab("pipeline");
  }

  function unlock() {
    $("adminGate").hidden = true;
    $("adminApp").hidden = false;
    var hash = (location.hash || "#buybox").replace("#", "");
    var known = ["buybox", "pipeline", "active", "review", "investors", "prospects", "brokers", "raise"];
    showTab(known.indexOf(hash) >= 0 ? hash : "buybox");
  }

  function checkSession() {
    return fetch("/api/admin-auth", { credentials: "same-origin" })
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok) unlock();
        else focusPinBox(0);
      })
      .catch(function () {
        focusPinBox(0);
      });
  }

  var pinBoxes = [0, 1, 2, 3].map(function (i) {
    return $("adminPin" + i);
  });
  var pinSubmitting = false;

  function pinValue() {
    return pinBoxes
      .map(function (box) {
        return String(box.value || "").replace(/\D/g, "").slice(0, 1);
      })
      .join("");
  }

  function focusPinBox(index) {
    var box = pinBoxes[Math.max(0, Math.min(3, index))];
    if (box) box.focus();
  }

  function clearPinBoxes() {
    pinBoxes.forEach(function (box) {
      box.value = "";
    });
    focusPinBox(0);
  }

  function fillPinBoxes(digits) {
    var chars = String(digits || "").replace(/\D/g, "").slice(0, 4).split("");
    pinBoxes.forEach(function (box, i) {
      box.value = chars[i] || "";
    });
    if (chars.length >= 4) submitPin();
    else focusPinBox(chars.length);
  }

  function submitPin() {
    var pin = pinValue();
    if (pinSubmitting || pin.length < 4) return;
    pinSubmitting = true;
    $("adminGateErr").textContent = "";
    fetch("/api/admin-auth", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: pin }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok && data && data.ok, error: data && data.error };
        });
      })
      .then(function (result) {
        pinSubmitting = false;
        if (result.ok) {
          clearPinBoxes();
          unlock();
        } else {
          $("adminGateErr").textContent = result.error || "Wrong PIN.";
          clearPinBoxes();
        }
      })
      .catch(function () {
        pinSubmitting = false;
        $("adminGateErr").textContent = "Could not check PIN.";
        clearPinBoxes();
      });
  }

  pinBoxes.forEach(function (box, index) {
    box.addEventListener("input", function () {
      var digits = String(box.value || "").replace(/\D/g, "");
      if (digits.length > 1) {
        fillPinBoxes(digits);
        return;
      }
      box.value = digits.slice(0, 1);
      if (box.value && index < 3) focusPinBox(index + 1);
      if (pinValue().length === 4) submitPin();
    });
    box.addEventListener("keydown", function (event) {
      if (event.key === "Backspace") {
        if (box.value) {
          box.value = "";
          event.preventDefault();
          return;
        }
        if (index > 0) {
          event.preventDefault();
          pinBoxes[index - 1].value = "";
          focusPinBox(index - 1);
        }
      }
      if (event.key === "ArrowLeft" && index > 0) {
        event.preventDefault();
        focusPinBox(index - 1);
      }
      if (event.key === "ArrowRight" && index < 3) {
        event.preventDefault();
        focusPinBox(index + 1);
      }
    });
    box.addEventListener("paste", function (event) {
      event.preventDefault();
      var text = "";
      if (event.clipboardData) text = event.clipboardData.getData("text");
      fillPinBoxes(text);
    });
    box.addEventListener("focus", function () {
      box.select();
    });
  });

  $("adminGateForm").addEventListener("submit", function (event) {
    event.preventDefault();
    submitPin();
  });

  $("adminLogout").addEventListener("click", function () {
    fetch("/api/admin-auth", { method: "DELETE", credentials: "same-origin" }).finally(function () {
      location.reload();
    });
  });

  document.querySelectorAll(".admin-tab").forEach(function (btn) {
    btn.addEventListener("click", function () {
      showTab(btn.getAttribute("data-tab"));
    });
  });

  document.querySelectorAll('a[href="#prospects"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      showTab("prospects");
    });
  });

  $("reviewForm").addEventListener("submit", function (event) {
    event.preventDefault();
    paintReview(window.PTAdminReview.evaluate(formInput()));
  });

  $("reviewSave").addEventListener("click", function () {
    if (lastResult) saveReview(lastResult);
  });

  $("reviewPush").addEventListener("click", function () {
    if (!lastResult) return;
    saveReview(lastResult);
    pushDeal({
      address: lastResult.input.address,
      units: lastResult.input.units,
      price: lastResult.input.price,
      verdict: lastResult.verdict,
    });
  });

  $("savedReviews").addEventListener("click", function (event) {
    var loadIdx = event.target.getAttribute("data-load");
    var pushIdx = event.target.getAttribute("data-push");
    var reviews = loadJson(REVIEWS_KEY, []);
    if (loadIdx != null) {
      var item = reviews[Number(loadIdx)];
      if (!item || !item.input) return;
      var form = $("reviewForm");
      Object.keys(item.input).forEach(function (key) {
        if (form[key]) form[key].value = item.input[key];
      });
      paintReview(window.PTAdminReview.evaluate(item.input));
    }
    if (pushIdx != null) {
      var saved = reviews[Number(pushIdx)];
      if (!saved) return;
      pushDeal(saved);
    }
  });

  checkSession();
})();
