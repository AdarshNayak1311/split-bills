import mongoose from "mongoose";
import { connect } from "../config/db.js";
import { seedUsers } from "./demo.js";
try {
  await connect();
  await seedUsers();
  console.log("Three demo accounts ready.");
} catch (error) {
  // Driver messages can contain connection details. Log only a safe diagnosis.
  let reason = "Check database availability and MONGODB_URI.";
  if (!process.env.MONGODB_URI || error.name === "MongoParseError") {
    reason = "Missing or invalid MongoDB connection string.";
  } else if ([18, 8000].includes(error.code) || /authentication failed/i.test(error.message)) {
    reason = "Check the Atlas database username and URL-encoded password.";
  } else if (error.code === 13) {
    reason = "Check database name and readWrite permissions.";
  } else if (/querySrv|ENOTFOUND|ENODATA/i.test(error.message)) {
    reason = "Check the Atlas SRV hostname and DNS.";
  } else if (error.name === "MongooseServerSelectionError") {
    reason = "Check cluster availability and the Atlas IP access list.";
  }
  console.error("Seed failed.", reason);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
