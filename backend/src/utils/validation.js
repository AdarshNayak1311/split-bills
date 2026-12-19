import mongoose from "mongoose";
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export function id(value) {
  if (typeof value !== "string" || !mongoose.isObjectIdOrHexString(value))
    fail(400, "Invalid ID.");
  return value.toLowerCase();
}
export function label(value, field, max) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max)
    fail(400, field + " must be 1–" + max + " characters.");
  return value.trim();
}
