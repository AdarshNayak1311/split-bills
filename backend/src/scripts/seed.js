import mongoose from "mongoose";
import { connect } from "../config/db.js";
import { seedUsers } from "./demo.js";
try {
  await connect();
  await seedUsers();
  console.log("Three demo accounts ready.");
} catch {
  console.error(
    "Seed failed. Check MONGODB_URI, permissions and database availability.",
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
