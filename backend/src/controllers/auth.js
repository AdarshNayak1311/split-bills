import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { fail, label } from "../utils/validation.js";

export async function login(req, res) {
  const email = label(req.body?.email, "Email", 254).toLowerCase();
  const password = req.body?.password;
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password) > 72
  )
    fail(400, "Enter a valid email and password.");
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    fail(401, "Incorrect email or password.");
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
  res.json({ token, user: { _id: user.id, name: user.name, email } });
}

export async function users(req, res) {
  res.json(await User.find().select("name").sort({ name: 1 }));
}
