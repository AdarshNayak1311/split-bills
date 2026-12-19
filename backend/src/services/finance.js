export function split(amount, members) {
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    !Array.isArray(members) ||
    !members.length ||
    members.some((id) => typeof id !== "string" || !id) ||
    new Set(members).size !== members.length
  )
    throw Error("Invalid split");
  const base = Math.floor(amount / members.length);
  const remainder = amount % members.length;
  // Preserve the group order so leftover paise always go to the same positions.
  return members.map((userId, index) => ({
    userId,
    amount: base + (index < remainder ? 1 : 0),
  }));
}

export function balances(members, expenses, settlements = []) {
  const totals = new Map(members.map((id) => [id, 0]));
  function adjust(id, change) {
    const next = totals.get(String(id)) + change;
    if (!Number.isSafeInteger(next)) throw Error("Invalid balance");
    totals.set(String(id), next);
  }
  for (const expense of expenses) {
    adjust(expense.paidBy, expense.amount);
    for (const share of expense.shares) adjust(share.userId, -share.amount);
  }
  for (const payment of settlements) {
    adjust(payment.fromUserId, payment.amount);
    adjust(payment.toUserId, -payment.amount);
  }
  return Array.from(totals, ([userId, amount]) => ({ userId, amount }));
}

export function suggest(rows) {
  // Work on copies, matching both sides in original member order.
  const debtors = rows
    .filter((row) => row.amount < 0)
    .map((row) => ({ ...row }));
  const creditors = rows
    .filter((row) => row.amount > 0)
    .map((row) => ({ ...row }));
  const payments = [];
  let index = 0;
  for (const debtor of debtors) {
    while (debtor.amount < 0) {
      const creditor = creditors[index];
      const amount = Math.min(-debtor.amount, creditor.amount);
      payments.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amount,
      });
      debtor.amount += amount;
      creditor.amount -= amount;
      if (creditor.amount === 0) index++;
    }
  }
  return payments;
}
