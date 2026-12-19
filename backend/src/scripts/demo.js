import bcrypt from "bcryptjs";
import { User } from "../models/index.js";

export async function seedUsers() {
  await User.init();
  for (const name of ["Amit Sharma", "Riya Verma", "Rahul Gupta"]) {
    const email = name.split(" ")[0].toLowerCase() + "@example.com";
    const passwordHash = await bcrypt.hash("Demo@123", 10);
    await User.updateOne(
      { email },
      { $set: { name, passwordHash } },
      { upsert: true, runValidators: true },
    );
  }
}
