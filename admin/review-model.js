/*
 * Admin deal review against the Property True multifamily buy box.
 * Uses the same sponsor assumptions as the Ward St example:
 * 2% acquisition fee, 2% of EGI asset management, 8% pref, 80/20 split,
 * 10% GP co-invest. Vacancy 5%, closing costs 2% of price, 30-year
 * amortization, 5-year hold, 3% annual growth, exit at the going-in cap,
 * 2% sale costs.
 */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.PTAdminReview = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var BUY_BOX = {
    markets: "Inland Empire / Riverside / San Bernardino",
    unitsMin: 5,
    unitsMax: 20,
    yearMin: 1970,
    yearMax: 1999,
    rentDiscountMin: 0.2,
    rentDiscountMax: 0.3,
    priceMin: 1500000,
    priceMax: 4000000,
    gpIncomeTarget: 150000,
  };

  var ASSUMPTIONS = {
    vacancyPct: 5,
    closingCostPct: 2,
    acquisitionFeePct: 2,
    assetMgmtPct: 2,
    prefPct: 8,
    lpSplit: 0.8,
    gpSplit: 0.2,
    gpCoinvestPct: 10,
    amortYears: 30,
    holdYears: 5,
    growthPct: 3,
    saleCostPct: 2,
  };

  var IE_CITIES = [
    "inland empire",
    "riverside",
    "san bernardino",
    "highland",
    "redlands",
    "loma linda",
    "colton",
    "rialto",
    "fontana",
    "ontario",
    "rancho cucamonga",
    "upland",
    "chino",
    "chino hills",
    "montclair",
    "corona",
    "norco",
    "eastvale",
    "jurupa valley",
    "moreno valley",
    "perris",
    "menifee",
    "lake elsinore",
    "wildomar",
    "murrieta",
    "temecula",
    "hemet",
    "san jacinto",
    "beaumont",
    "banning",
    "calimesa",
    "yucaipa",
    "grand terrace",
    "bloomington",
    "muscoy",
    "rubidoux",
    "mira loma",
    "pedley",
    "home gardens",
    "woodcrest",
    "march air",
    "canyon lake",
    "lake mathews",
    "mead valley",
    "nuevo",
    "winchester",
    "french valley",
    "homeland",
    "sun city",
    "menifee lakes",
    "quail valley",
    "romoland",
    "good hope",
    "lakeview",
    "apple valley",
    "victorville",
    "hesperia",
    "adelanto",
    "barstow",
    "needles",
    "twentynine palms",
    "yucca valley",
    "joshua tree",
    "big bear",
    "crestline",
    "lake arrowhead",
    "running springs",
    "wrightwood",
    "phelan",
    "oak hills",
    "pinon hills",
    "lucerne valley",
    "grand terrace",
    "blythe",
    "indio",
    "palm springs",
    "palm desert",
    "cathedral city",
    "la quinta",
    "coachella",
    "desert hot springs",
    "rancho mirage",
    "indian wells",
  ];

  function num(value) {
    var n = Number(value);
    return isFinite(n) ? n : 0;
  }

  function cents(n) {
    if (!isFinite(n)) return 0;
    return Math.round(n * 100) / 100;
  }

  function monthlyPayment(principal, annualRatePct, years) {
    var nper = years * 12;
    if (!(principal > 0) || !(nper > 0)) return 0;
    var r = annualRatePct / 100 / 12;
    if (r === 0) return principal / nper;
    var pow = Math.pow(1 + r, nper);
    return (principal * r * pow) / (pow - 1);
  }

  function remainingBalance(principal, annualRatePct, years, afterYears) {
    var payment = monthlyPayment(principal, annualRatePct, years);
    var r = annualRatePct / 100 / 12;
    var balance = principal > 0 ? principal : 0;
    var months = Math.max(0, afterYears) * 12;
    for (var m = 0; m < months; m++) {
      if (balance <= 0.005) return 0;
      var interest = balance * r;
      var princ = payment - interest;
      if (princ > balance) princ = balance;
      balance -= princ;
    }
    return Math.max(0, balance);
  }

  function npv(rate, flows) {
    var total = 0;
    for (var t = 0; t < flows.length; t++) total += flows[t] / Math.pow(1 + rate, t);
    return total;
  }

  function irr(flows) {
    if (!flows || flows.length < 2) return null;
    var hasPos = false;
    var hasNeg = false;
    for (var i = 0; i < flows.length; i++) {
      if (flows[i] > 0) hasPos = true;
      if (flows[i] < 0) hasNeg = true;
    }
    if (!hasPos || !hasNeg) return null;
    var rate = 0.1;
    for (var n = 0; n < 50; n++) {
      var value = npv(rate, flows);
      var slope = 0;
      for (var t = 1; t < flows.length; t++) slope -= (t * flows[t]) / Math.pow(1 + rate, t + 1);
      if (!isFinite(slope) || Math.abs(slope) < 1e-12) break;
      var next = rate - value / slope;
      if (!isFinite(next)) break;
      if (next <= -0.99) next = -0.99;
      if (Math.abs(next - rate) < 1e-10) return next;
      rate = next;
    }
    var lo = -0.9;
    var hi = 5;
    var flo = npv(lo, flows);
    var fhi = npv(hi, flows);
    if (flo * fhi > 0) return isFinite(rate) ? rate : null;
    for (var b = 0; b < 80; b++) {
      var mid = (lo + hi) / 2;
      var fm = npv(mid, flows);
      if (flo * fm <= 0) {
        hi = mid;
        fhi = fm;
      } else {
        lo = mid;
        flo = fm;
      }
    }
    return (lo + hi) / 2;
  }

  function locationPass(address) {
    var text = String(address || "").toLowerCase();
    if (!text.trim()) return false;
    for (var i = 0; i < IE_CITIES.length; i++) {
      if (text.indexOf(IE_CITIES[i].trim()) !== -1) return true;
    }
    return /\b(ca|california)\b/.test(text) && /\b9(17|2[2-5])\d{2}\b/.test(text);
  }

  function grow(value, yearIndex) {
    return value * Math.pow(1 + ASSUMPTIONS.growthPct / 100, yearIndex);
  }

  function waterfallYear(cash, unpaidPref, lpEquity, gpEquity) {
    var prefDue = unpaidPref + (lpEquity + gpEquity) * (ASSUMPTIONS.prefPct / 100);
    var prefPaid = Math.max(0, Math.min(cash, prefDue));
    var leftover = Math.max(0, cash - prefPaid);
    var unpaid = Math.max(0, prefDue - prefPaid);
    var lpPref = prefDue > 0 ? prefPaid * (lpEquity / (lpEquity + gpEquity || 1)) : 0;
    var gpPref = prefPaid - lpPref;
    var lpResidual = leftover * ASSUMPTIONS.lpSplit;
    var gpPromote = leftover * ASSUMPTIONS.gpSplit;
    return {
      prefPaid: cents(prefPaid),
      unpaidPref: cents(unpaid),
      lpCash: cents(lpPref + lpResidual),
      gpCoinvestCash: cents(gpPref),
      gpPromote: cents(gpPromote),
      leftover: cents(leftover),
    };
  }

  function evaluate(input) {
    var address = String(input.address || "").trim();
    var listingUrl = String(input.listingUrl || "").trim();
    var price = num(input.price);
    var units = num(input.units);
    var yearBuilt = num(input.yearBuilt);
    var currentRentMonthly = num(input.currentRentMonthly);
    var marketRentMonthly = num(input.marketRentMonthly);
    var taxesAnnual = Math.max(0, num(input.taxesAnnual));
    var loanRate = num(input.loanRate);
    var ltvPct = num(input.ltvPct);
    var expenseMode = input.expenseMode === "ratio" ? "ratio" : "dollars";
    var expensesAnnual = Math.max(0, num(input.expensesAnnual));
    var expenseRatioPct = Math.max(0, num(input.expenseRatioPct));

    var gpr = currentRentMonthly * 12;
    var marketGpr = marketRentMonthly * 12;
    var vacancyLoss = gpr * (ASSUMPTIONS.vacancyPct / 100);
    var egi = gpr - vacancyLoss;
    var baseExpenses =
      expenseMode === "ratio" ? egi * (expenseRatioPct / 100) : expensesAnnual;
    var assetMgmtFee = egi * (ASSUMPTIONS.assetMgmtPct / 100);
    var operatingExpenses = baseExpenses + taxesAnnual + assetMgmtFee;
    var noi = egi - operatingExpenses;
    var capRate = price > 0 ? noi / price : null;

    var loan = price * (ltvPct / 100);
    var downPayment = Math.max(0, price - loan);
    var closingCosts = price * (ASSUMPTIONS.closingCostPct / 100);
    var acquisitionFee = price * (ASSUMPTIONS.acquisitionFeePct / 100);
    var equity = downPayment + closingCosts + acquisitionFee;
    var gpEquity = equity * (ASSUMPTIONS.gpCoinvestPct / 100);
    var lpEquity = equity - gpEquity;

    var monthlyPI = monthlyPayment(loan, loanRate, ASSUMPTIONS.amortYears);
    var annualDebtService = monthlyPI * 12;
    var dscr = annualDebtService > 0 ? noi / annualDebtService : null;
    var year1CashFlow = noi - annualDebtService;

    var rentDiscount =
      marketGpr > 0 ? (marketGpr - gpr) / marketGpr : null;

    var years = [];
    var unpaidPref = 0;
    var lpFlows = [-lpEquity];
    var gpSponsor = acquisitionFee;
    var lpDistributions = 0;

    for (var y = 1; y <= ASSUMPTIONS.holdYears; y++) {
      var yearNoi = grow(noi, y - 1);
      var yearEgi = grow(egi, y - 1);
      var yearAm = yearEgi * (ASSUMPTIONS.assetMgmtPct / 100);
      var yearCf = yearNoi - annualDebtService;
      var split = waterfallYear(Math.max(0, yearCf), unpaidPref, lpEquity, gpEquity);
      unpaidPref = split.unpaidPref;
      var lpYear = split.lpCash;
      var gpYear = yearAm + split.gpCoinvestCash + split.gpPromote;
      if (y === 1) gpYear += acquisitionFee;
      years.push({
        year: y,
        noi: cents(yearNoi),
        cashFlow: cents(yearCf),
        assetMgmtFee: cents(yearAm),
        lpCash: cents(lpYear),
        gpSponsorEconomics: cents(gpYear),
      });
      lpDistributions += lpYear;
      gpSponsor += yearAm + split.gpCoinvestCash + split.gpPromote;
      if (y < ASSUMPTIONS.holdYears) lpFlows.push(lpYear);
    }

    var exitNoi = grow(noi, ASSUMPTIONS.holdYears);
    var exitCap = capRate && capRate > 0 ? capRate : 0.065;
    var salePrice = exitCap > 0 ? exitNoi / exitCap : 0;
    var saleCosts = salePrice * (ASSUMPTIONS.saleCostPct / 100);
    var loanBalance = remainingBalance(loan, loanRate, ASSUMPTIONS.amortYears, ASSUMPTIONS.holdYears);
    var netSale = salePrice - saleCosts - loanBalance;
    var capitalBackLp = Math.min(Math.max(netSale, 0), lpEquity);
    var capitalBackGp = Math.min(Math.max(netSale - capitalBackLp, 0), gpEquity);
    var saleResidual = Math.max(0, netSale - lpEquity - gpEquity);
    var saleSplit = waterfallYear(saleResidual + Math.max(0, unpaidPref > 0 ? 0 : 0), unpaidPref, lpEquity, gpEquity);
    var lpSale = capitalBackLp + saleSplit.lpCash;
    var gpSale = capitalBackGp + saleSplit.gpCoinvestCash + saleSplit.gpPromote;
    lpDistributions += lpSale;
    gpSponsor += gpSale;
    lpFlows.push((years[years.length - 1] ? years[years.length - 1].lpCash : 0) + lpSale);

    var lpIrr = irr(lpFlows);
    var equityMultiple = lpEquity > 0 ? lpDistributions / lpEquity : null;
    var year1Gp = years[0] ? years[0].gpSponsorEconomics : acquisitionFee + assetMgmtFee;

    var criteria = [
      {
        id: "location",
        label: "Market: Inland Empire / Riverside / San Bernardino",
        pass: locationPass(address),
        detail: address || "Address required",
      },
      {
        id: "units",
        label: "Unit count: 5–20 units",
        pass: units >= BUY_BOX.unitsMin && units <= BUY_BOX.unitsMax,
        detail: units ? units + " units" : "Unit count required",
      },
      {
        id: "year",
        label: "Year built: 1970s–1990s",
        pass: yearBuilt >= BUY_BOX.yearMin && yearBuilt <= BUY_BOX.yearMax,
        detail: yearBuilt ? String(yearBuilt) : "Year built required",
      },
      {
        id: "rents",
        label: "Rents 20–30% below market",
        pass:
          rentDiscount != null &&
          rentDiscount + 1e-9 >= BUY_BOX.rentDiscountMin &&
          rentDiscount - 1e-9 <= BUY_BOX.rentDiscountMax,
        detail:
          rentDiscount == null
            ? "Current and market rents required"
            : (rentDiscount * 100).toFixed(1) + "% below market",
      },
      {
        id: "price",
        label: "Price: $1.5M–$4M",
        pass: price >= BUY_BOX.priceMin && price <= BUY_BOX.priceMax,
        detail: price ? "$" + Math.round(price).toLocaleString() : "Price required",
      },
      {
        id: "cashflow",
        label: "Cash flow from day one",
        pass: year1CashFlow > 0,
        detail: "Year 1 cash flow " + (year1CashFlow >= 0 ? "+" : "") + "$" + Math.round(year1CashFlow).toLocaleString(),
      },
      {
        id: "gpIncome",
        label: "GP income target: about $150,000 per year",
        pass: year1Gp + 1e-6 >= BUY_BOX.gpIncomeTarget * 0.9,
        detail: "Year 1 GP sponsor economics $" + Math.round(year1Gp).toLocaleString(),
      },
    ];

    var hardFails = criteria.filter(function (row) {
      return row.id !== "gpIncome" && !row.pass;
    });

    return {
      input: {
        address: address,
        listingUrl: listingUrl,
        price: price,
        units: units,
        yearBuilt: yearBuilt,
        currentRentMonthly: currentRentMonthly,
        marketRentMonthly: marketRentMonthly,
        expenseMode: expenseMode,
        expensesAnnual: expensesAnnual,
        expenseRatioPct: expenseRatioPct,
        taxesAnnual: taxesAnnual,
        loanRate: loanRate,
        ltvPct: ltvPct,
      },
      assumptions: ASSUMPTIONS,
      buyBox: BUY_BOX,
      gpr: cents(gpr),
      marketGpr: cents(marketGpr),
      vacancyLoss: cents(vacancyLoss),
      egi: cents(egi),
      baseExpenses: cents(baseExpenses),
      taxesAnnual: cents(taxesAnnual),
      assetMgmtFee: cents(assetMgmtFee),
      operatingExpenses: cents(operatingExpenses),
      noi: cents(noi),
      capRate: capRate,
      loan: cents(loan),
      downPayment: cents(downPayment),
      closingCosts: cents(closingCosts),
      acquisitionFee: cents(acquisitionFee),
      equity: cents(equity),
      lpEquity: cents(lpEquity),
      gpEquity: cents(gpEquity),
      monthlyPI: cents(monthlyPI),
      annualDebtService: cents(annualDebtService),
      dscr: dscr,
      year1CashFlow: cents(year1CashFlow),
      rentDiscount: rentDiscount,
      year1Gp: cents(year1Gp),
      gpSponsorFiveYear: cents(gpSponsor),
      lpIrr: lpIrr,
      equityMultiple: equityMultiple,
      salePrice: cents(salePrice),
      years: years,
      criteria: criteria,
      verdict: hardFails.length === 0 ? "pass" : "fail",
    };
  }

  return {
    BUY_BOX: BUY_BOX,
    ASSUMPTIONS: ASSUMPTIONS,
    evaluate: evaluate,
    irr: irr,
    monthlyPayment: monthlyPayment,
    locationPass: locationPass,
  };
});
