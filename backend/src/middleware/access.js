import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User, Group } from "../models/index.js";
import { id, fail } from "../utils/validation.js";

export async function authenticate(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    fail(401, "Please sign in again.");
  }
  if (
    !mongoose.isObjectIdOrHexString(payload.sub) ||
    !(await User.exists({ _id: payload.sub }))
  )
    fail(401, "Invalid session.");
  req.userId = payload.sub;
  next();
}

export async function member(req, res, next) {
  const group = await Group.findById(id(req.params.id)).populate(
    "members",
    "name",
  );
  if (!group) fail(404, "Group not found.");
  req.memberIds = group.members.map((user) => user.id);
  if (!req.memberIds.includes(req.userId))
    fail(403, "Only group members have access.");
  req.group = group;
  next();
}
