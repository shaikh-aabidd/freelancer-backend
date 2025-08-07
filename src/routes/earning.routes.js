// routes/earning.routes.js
import express from "express";
import { getEarnings } from "../controllers/earning.controller.js";
import {verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/my-earnings", verifyJWT, getEarnings);

export default router;
