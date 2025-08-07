import express from "express";
import { stripeWebhookHandler } from "../controllers/webhook.controller.js";

const router = express.Router();

// Stripe requires raw body for webhooks
router.post("/stripe", express.raw({ type: "application/json" }), stripeWebhookHandler);

export default router;
