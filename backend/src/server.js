import { connect } from "./config/db.js";
import { app } from "./app.js";

const port = Number(process.env.PORT || 5000);
if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL?.startsWith("https://")) {
  console.error("Set CLIENT_URL to the HTTPS frontend origin.");
  process.exit(1);
}
if (
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET === "replace_with_a_long_random_secret"
) {
  console.error("Set a unique JWT_SECRET in backend/.env.");
  process.exit(1);
}
try {
  await connect();
  app
    .listen(port, () => console.log("API listening on port", port))
    .on("error", () => {
      console.error("Unable to listen. Check PORT.");
      process.exit(1);
    });
} catch {
  console.error(
    "Startup failed. Check MONGODB_URI, database availability and PORT.",
  );
  process.exit(1);
}
