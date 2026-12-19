import { Group, User, Expense, Settlement } from "../models/index.js";
import { fail, id, label } from "../utils/validation.js";
import { split, balances, suggest } from "../services/finance.js";

const newest = { createdAt: -1, _id: -1 };

export async function list(req, res) {
  res.json(
    await Group.find({ members: req.userId })
      .populate("members", "name")
      .sort(newest),
  );
}

export async function create(req, res) {
  const name = label(req.body?.name, "Group name", 80);
  const memberIds = req.body?.memberIds;
  if (!Array.isArray(memberIds)) fail(400, "Choose group members.");
  const members = [...new Set([req.userId, ...memberIds.map(id)])];
  if (members.length < 2) fail(400, "Choose at least one other member.");
  if ((await User.countDocuments({ _id: { $in: members } })) !== members.length)
    fail(400, "Unknown member.");
  const group = await Group.create({ name, members, creator: req.userId });
  res.status(201).json(await group.populate("members", "name"));
}

async function ledger(req) {
  const filter = { group: req.group.id };
  const [expenses, settlements] = await Promise.all([
    Expense.find(filter).sort(newest).lean(),
    Settlement.find(filter).sort(newest).lean(),
  ]);
  const current = balances(req.memberIds, expenses, settlements);
  return {
    expenses,
    settlements,
    balances: current,
    suggestions: suggest(current),
  };
}

export async function details(req, res) {
  res.json({ group: req.group, ...(await ledger(req)) });
}

export async function settle(req, res) {
  const fromUserId = id(req.body?.fromUserId);
  const toUserId = id(req.body?.toUserId);
  const amount = req.body.amount;
  if (
    fromUserId === toUserId ||
    ![fromUserId, toUserId].every((user) => req.memberIds.includes(user))
  )
    fail(400, "Select two different group members.");
  if (!Number.isSafeInteger(amount) || amount <= 0)
    fail(400, "Payment must be positive whole paise.");
  const { balances } = await ledger(req);
  const sender = balances.find((row) => row.userId === fromUserId);
  const receiver = balances.find((row) => row.userId === toUserId);
  if (amount > -sender.amount || amount > receiver.amount)
    fail(
      400,
      "Payment exceeds outstanding debt or credit. Check current balances.",
    );
  const payment = await Settlement.create({
    group: req.group.id,
    fromUserId,
    toUserId,
    amount,
    createdBy: req.userId,
  });
  res.status(201).json(payment);
}

export async function addExpense(req, res) {
  const description = label(req.body?.description, "Description", 160);
  const amount = req.body.amount;
  if (!Number.isSafeInteger(amount) || amount < 100 || amount > 10000000)
    fail(400, "Use whole paise between ₹1 and ₹1,00,000.");
  const paidBy = id(req.body.paidBy);
  if (!req.memberIds.includes(paidBy))
    fail(400, "Payer must be a group member.");
  const shares = split(amount, req.memberIds);
  const expense = await Expense.create({
    group: req.group.id,
    description,
    amount,
    paidBy,
    shares,
    createdBy: req.userId,
  });
  res.status(201).json(expense);
}
