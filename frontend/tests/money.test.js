import test from "node:test";
import assert from "node:assert/strict";
import { rupees, paise, decimal } from "../src/utils/money.js";
test("exact string conversion and Indian grouping", () => {
  assert.equal(paise("1.01"), 101);
  assert.equal(paise("0.1"), 10);
  assert.equal(rupees(10000000), "₹1,00,000.00");
  for (const amount of [1, 29, 100, 10000, 9999999])
    assert.equal(paise(decimal(amount)), amount);
});
test("reject fractional paise and malformed values", () => {
  for (const input of ["0", "1.002", "1e2", "", "-2", "1,000", "+2", "NaN"])
    assert.throws(() => paise(input));
});
