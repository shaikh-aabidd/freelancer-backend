// routes/message.route.js
import { Router } from "express";
import { sendMessage, getConversation } from "../controllers/message.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();
router.post("/", verifyJWT, sendMessage);
router.get("/:userId", verifyJWT, getConversation);

export default router;
