import express from "express";
import cors from "cors";
import { login, users } from "./controllers/auth.js";
import { authenticate } from "./middleware/access.js";
import groups from "./routes/groups.js";

export const app = express();
app.disable("x-powered-by");
const clientOrigin = process.env.CLIENT_URL || "http://localhost:5173";
app.use(cors({ origin: [new URL(clientOrigin).origin] }));
app.use(express.json({ limit: "16kb" }));
app.get("/health", (req, res) => res.json({ ok: true }));
app.post("/auth/login", login);
app.use(authenticate);
app.get("/users", users);
app.use("/groups", groups);
app.use((req, res) => res.status(404).json({ message: "Route not found." }));
app.use((error, req, res, next) => {
  if (
    error.type === "entity.parse.failed" ||
    error.type === "entity.too.large" ||
    error instanceof URIError
  )
    return res.status(400).json({ message: "Invalid or oversized request." });
  if ([400, 401, 403, 404].includes(error.status))
    return res.status(error.status).json({ message: error.message });
  console.error("Request failed", error.name);
  res
    .status(500)
    .json({ message: "Unable to complete request. Please try again." });
});
