import test from "node:test";
import assert from "node:assert/strict";
import { split, balances, suggest } from "../src/services/finance.js";
const members = ["a", "b", "c"];
const amounts = (rows) => rows.map((row) => row.amount);
const expense = (amount, paidBy) => ({
  amount,
  paidBy,
  shares: split(amount, members),
});
const dinner = expense(90000, "a");

test("equal shares and stable remainder", () => {
  assert.deepEqual(amounts(dinner.shares), [30000, 30000, 30000]);
  assert.deepEqual(amounts(split(10000, members)), [3334, 3333, 3333]);
  assert.deepEqual(amounts(split(2, members)), [1, 1, 0]);
});
test("conservation, fairness and determinism", () => {
  for (let value = 1; value <= 10000; value++) {
    const rows = split(value, members);
    assert.deepEqual(rows, split(value, members));
    const shares = amounts(rows);
    assert.ok(shares.every(Number.isSafeInteger));
    assert.equal(
      shares.reduce((a, b) => a + b),
      value,
    );
    assert.ok(Math.max(...shares) - Math.min(...shares) <= 1);
  }
});
test("invalid split inputs", () => {
  for (const value of [-1, 0, NaN, Infinity, 1.1, "100", null, 2 ** 53])
    assert.throws(() => split(value, members));
  for (const ids of [[], null, ["a", "a"], [null]])
    assert.throws(() => split(100, ids));
});
test("one payer and multiple payers preserve zero sum", () => {
  assert.deepEqual(
    amounts(balances(members, [dinner])),
    [60000, -30000, -30000],
  );
  const result = amounts(balances(members, [dinner, expense(10000, "b")]));
  assert.deepEqual(result, [56666, -23333, -33333]);
  assert.equal(
    result.reduce((a, b) => a + b),
    0,
  );
});
test("partial and full repayments", () => {
  const partial = { fromUserId: "b", toUserId: "a", amount: 1 };
  const rows = balances(members, [dinner], [partial]);
  assert.deepEqual(amounts(rows), [59999, -29999, -30000]);
  const final = balances(members, [dinner], [partial, ...suggest(rows)]);
  assert.deepEqual(amounts(final), [0, 0, 0]);
  assert.deepEqual(suggest(final), []);
});
test("multiple creditors and debtors, deterministic and immutable", () => {
  const rows = [40000, 10000, -15001, -34999].map((amount, i) =>
    Object.freeze({ amount, userId: String(i) }),
  );
  const payments = suggest(Object.freeze(rows));
  assert.deepEqual(amounts(payments), [15001, 24999, 10000]);
  assert.deepEqual(suggest(rows), payments);
  const result = rows.map(
    ({ userId, amount }) =>
      amount +
      payments.reduce(
        (sum, p) =>
          sum +
          (p.fromUserId === userId
            ? p.amount
            : p.toUserId === userId
              ? -p.amount
              : 0),
        0,
      ),
  );
  assert.deepEqual(result, [0, 0, 0, 0]);
});
