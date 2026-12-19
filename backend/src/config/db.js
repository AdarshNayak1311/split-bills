import "dotenv/config";
import mongoose from "mongoose";

export async function connect() {
  if (!process.env.MONGODB_URI) throw Error("Missing database URI");
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
}
