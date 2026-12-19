import { Router } from "express";
import { member } from "../middleware/access.js";
import {
  list,
  create,
  details,
  addExpense,
  settle,
} from "../controllers/groups.js";
const router = Router();
router.get("/", list);
router.post("/", create);
router.get("/:id", member, details);
// Keep validation and writes together on this single API process.
const busy = new Set();
function oneWrite(handler) {
  return async (req, res) => {
    const key = req.group.id;
    if (busy.has(key))
      return res
        .status(409)
        .json({ message: "Group is being updated. Refresh and try again." });
    busy.add(key);
    try {
      await handler(req, res);
    } finally {
      busy.delete(key);
    }
  };
}
router.post("/:id/expenses", member, oneWrite(addExpense));
router.post("/:id/settlements", member, oneWrite(settle));
export default router;
