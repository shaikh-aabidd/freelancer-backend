import { Router } from "express";
import { createCheckoutSession } from "../controllers/payment.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post('/',verifyJWT,createCheckoutSession);

export default router;