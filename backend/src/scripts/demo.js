import bcrypt from "bcryptjs";
import { User } from "../models/index.js";

export async function seedUsers() {
  await User.init();
  for (const name of ["Adarsh Nayak", "Muskan Sharma", "Pragya Gupta"]) {
    const email = name.split(" ")[0].toLowerCase() + "@example.com";
    const passwordHash = await bcrypt.hash("Demo@123", 10);
    await User.updateOne(
      { email },
      process.env.NODE_ENV === "production"
        ? { $setOnInsert: { name, passwordHash } }
        : { $set: { name, passwordHash } },
      { upsert: true, runValidators: true },
    );
  }
}
