#!/usr/bin/env node
"use strict";

var assert = require("assert");
var review = require("./review-model.js");

var failures = 0;

function check(name, fn) {
  try {
    fn();
    console.log("ok  " + name);
  } catch (err) {
    failures += 1;
    console.error("FAIL " + name);
    console.error("     " + (err && err.message ? err.message : err));
  }
}

function close(actual, expected, tol) {
  assert.ok(isFinite(actual), "expected a finite number, got " + actual);
  assert.ok(Math.abs(actual - expected) <= tol, actual + " not within " + tol + " of " + expected);
}

check("Highland address matches the Inland Empire buy box", function () {
  assert.strictEqual(review.locationPass("26674 Ward St, Highland CA"), true);
});

check("Orange County address misses the Inland Empire buy box", function () {
  assert.strictEqual(review.locationPass("100 Main St, Irvine CA"), false);
});

check("30-year 6.45% payment on the Ward St loan amount", function () {
  var payment = review.monthlyPayment(2242500, 6.45, 30);
  close(payment, 14100, 50);
});

check("in-box Highland listing can pass core buy-box screens", function () {
  var result = review.evaluate({
    address: "26674 Ward St, Highland CA",
    listingUrl: "https://example.com/listing",
    price: 3450000,
    units: 20,
    yearBuilt: 1986,
    currentRentMonthly: 28000,
    marketRentMonthly: 37300,
    expenseMode: "dollars",
    expensesAnnual: 145000,
    taxesAnnual: 38000,
    loanRate: 6.45,
    ltvPct: 65,
  });
  assert.strictEqual(result.criteria.find(function (row) { return row.id === "location"; }).pass, true);
  assert.strictEqual(result.criteria.find(function (row) { return row.id === "units"; }).pass, true);
  assert.strictEqual(result.criteria.find(function (row) { return row.id === "year"; }).pass, true);
  assert.strictEqual(result.criteria.find(function (row) { return row.id === "price"; }).pass, true);
  assert.ok(result.noi !== 0);
  assert.ok(result.capRate > 0);
  assert.ok(result.dscr > 0);
  close(result.acquisitionFee, 3450000 * 0.02, 0.01);
  close(result.gpEquity / result.equity, 0.1, 0.0001);
  assert.ok(result.lpIrr == null || isFinite(result.lpIrr));
});

check("4-unit deal fails the 5-20 unit screen", function () {
  var result = review.evaluate({
    address: "Highland CA",
    price: 2000000,
    units: 4,
    yearBuilt: 1980,
    currentRentMonthly: 8000,
    marketRentMonthly: 11000,
    expenseMode: "ratio",
    expenseRatioPct: 35,
    taxesAnnual: 18000,
    loanRate: 6.5,
    ltvPct: 65,
  });
  assert.strictEqual(result.criteria.find(function (row) { return row.id === "units"; }).pass, false);
  assert.strictEqual(result.verdict, "fail");
});

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("all passed");
