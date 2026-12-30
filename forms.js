(function () {
  const LEAD = "form[data-cm-form], form[data-tool], #accessForm";

  const digits = (value) => String(value || "").replace(/\D/g, "");

  const formatPhone = (value) => {
    const d = digits(value).slice(0, 10);
    if (d.length < 4) return d;
    if (d.length < 7) return "(" + d.slice(0, 3) + ") " + d.slice(3);
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  };

  const formatMoney = (value) => {
    const d = digits(value).slice(0, 12);
    if (!d) return "";
    return "$" + Number(d).toLocaleString("en-US");
  };

  const isPhone = (field) =>
    field && (field.name === "phone" || field.type === "tel" || field.id === "phone");

  const isMoney = (field) => {
    if (!field || field.tagName !== "INPUT") return false;
    const name = String(field.name || "").toLowerCase();
    if (/(budget|price|amount|offer|value)/.test(name) && field.type !== "number" && field.tagName === "INPUT") {
      if (field.tagName === "SELECT") return false;
      return field.type !== "hidden" && field.type !== "number";
    }
    const label = field.id && document.querySelector('label[for="' + field.id + '"]');
    const text = ((label && label.textContent) || (field.closest("label") && field.closest("label").textContent) || "").toLowerCase();
    return /budget|\$|price|amount/.test(text) && field.type !== "number" && field.tagName !== "SELECT";
  };

  const setCaretFromDigits = (field, formatted, digitCount) => {
    let seen = 0;
    let pos = formatted.length;
    if (digitCount <= 0) pos = formatted.startsWith("$") ? 1 : 0;
    else {
      for (let i = 0; i < formatted.length; i += 1) {
        if (/\d/.test(formatted[i])) seen += 1;
        if (seen >= digitCount) {
          pos = i + 1;
          break;
        }
      }
    }
    field.setSelectionRange(pos, pos);
  };

  const onInput = (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement)) return;
    if (!isPhone(field) && !isMoney(field)) return;
    const start = field.selectionStart || 0;
    const digitCount = digits(field.value.slice(0, start)).length;
    const next = isPhone(field) ? formatPhone(field.value) : formatMoney(field.value);
    field.value = next;
    setCaretFromDigits(field, next, digitCount);
  };

  document.addEventListener("input", onInput);

  const stripForm = (form) => {
    form.querySelectorAll("input").forEach((field) => {
      if (isPhone(field)) field.value = digits(field.value);
      else if (isMoney(field)) field.value = digits(field.value);
    });
  };

  document.addEventListener(
    "submit",
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (!form.matches(LEAD) && !form.querySelector("[name='phone'], [name='budget']")) return;
      stripForm(form);
    },
    true
  );

  const cityFromPage = () => {
    const part = (location.pathname.split("/").filter(Boolean)[0] || "").toLowerCase();
    if (part && !part.endsWith(".html") && part !== "markets" && part !== "thank-you" && part !== "api" && part !== "re") {
      return part;
    }
    const site = document.body && document.body.getAttribute("data-site");
    if (site && site !== "re") return site;
    return "";
  };

  const formName = (form) => {
    if (form.id === "accessForm") return "private-access";
    const tool = form.getAttribute("data-tool");
    if (tool) return tool;
    const type = form.querySelector("[name='form_type']");
    if (type && type.value) return String(type.value).replace(/_/g, "-");
    return form.getAttribute("data-cm-form") || form.getAttribute("name") || form.id || "request";
  };

  window.propertyTrueLead = {
    city: cityFromPage,
    formName,
    honeypotFilled(form) {
      const honey = form.querySelector("[name='_honey']");
      return Boolean(honey && String(honey.value || "").trim());
    },
    redirect(form) {
      const params = new URLSearchParams();
      params.set("form", formName(form));
      const city = cityFromPage();
      if (city) params.set("city", city);
      try {
        sessionStorage.setItem("pt-lead-pending", params.toString());
      } catch (err) {
        /* private mode still redirects */
      }
      location.assign("/thank-you?" + params.toString());
    },
  };
})();
