import { Schema, model } from "mongoose";

const ref = (name) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required: true,
});
const label = (maxlength) => ({
  type: String,
  required: true,
  trim: true,
  maxlength,
});
const money = (min) => ({
  type: Number,
  required: true,
  min,
  validate: Number.isSafeInteger,
});
const options = { timestamps: true, versionKey: false };

export const User = model(
  "User",
  new Schema(
    {
      name: label(80),
      email: { ...label(254), lowercase: true, unique: true },
      passwordHash: { type: String, required: true, select: false },
    },
    options,
  ),
);

const groupSchema = new Schema(
  {
    name: label(80),
    creator: ref("User"),
    members: {
      type: [ref("User")],
      validate: (ids) =>
        ids.length >= 2 && new Set(ids.map(String)).size === ids.length,
    },
  },
  options,
);
groupSchema.index({ members: 1, createdAt: -1 });
export const Group = model("Group", groupSchema);

const shareSchema = new Schema(
  { userId: ref("User"), amount: money(0) },
  { _id: false },
);
const expenseSchema = new Schema(
  {
    group: ref("Group"),
    description: label(160),
    amount: { ...money(100), max: 10000000 },
    paidBy: ref("User"),
    createdBy: ref("User"),
    shares: { type: [shareSchema], validate: (items) => items.length >= 2 },
  },
  options,
);
expenseSchema.index({ group: 1, createdAt: -1, _id: -1 });
export const Expense = model("Expense", expenseSchema);

const settlementSchema = new Schema(
  {
    group: ref("Group"),
    fromUserId: ref("User"),
    toUserId: ref("User"),
    amount: money(1),
    createdBy: ref("User"),
  },
  options,
);
settlementSchema.index({ group: 1, createdAt: -1, _id: -1 });
export const Settlement = model("Settlement", settlementSchema);
