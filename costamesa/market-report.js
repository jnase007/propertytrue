(function () {
  "use strict";

  function hideTip(chart) {
    var tip = chart.querySelector(".cm-chart-tooltip");
    if (!tip) return;
    tip.hidden = true;
    tip.textContent = "";
    tip.classList.remove("is-below");
  }

  function showTip(chart, point) {
    var tip = chart.querySelector(".cm-chart-tooltip");
    var frame = chart.querySelector(".cm-chart-frame");
    if (!tip || !frame || !point) return;
    tip.hidden = false;
    tip.classList.remove("is-below");
    tip.textContent = point.getAttribute("data-tip") || "";
    var frameBox = frame.getBoundingClientRect();
    var pointBox = point.getBoundingClientRect();
    var left = pointBox.left - frameBox.left + pointBox.width / 2;
    var top = pointBox.top - frameBox.top;
    var tipWidth = tip.offsetWidth || 160;
    var minLeft = tipWidth / 2 + 6;
    var maxLeft = frameBox.width - tipWidth / 2 - 6;
    tip.style.left = Math.max(minLeft, Math.min(left, maxLeft)) + "px";
    if (top < 52) {
      tip.classList.add("is-below");
      tip.style.top = pointBox.bottom - frameBox.top + "px";
    } else {
      tip.style.top = top + "px";
    }
  }

  document.querySelectorAll(".cm-market-chart").forEach(function (chart) {
    var points = chart.querySelectorAll(".cm-chart-point");
    points.forEach(function (point) {
      point.addEventListener("pointerenter", function (event) {
        if (event.pointerType === "touch") return;
        showTip(chart, point);
      });
      point.addEventListener("focus", function () {
        showTip(chart, point);
      });
      point.addEventListener("focusin", function () {
        showTip(chart, point);
      });
      point.addEventListener("click", function (event) {
        event.preventDefault();
        showTip(chart, point);
      });
      point.addEventListener("blur", function () {
        hideTip(chart);
      });
    });
    chart.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "touch") return;
      if (!chart.contains(document.activeElement)) hideTip(chart);
    });
  });

  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest(".cm-chart-point")) return;
    document.querySelectorAll(".cm-market-chart").forEach(hideTip);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    document.querySelectorAll(".cm-market-chart").forEach(hideTip);
  });
})();
