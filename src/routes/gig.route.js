import { Router } from "express";
import {
  getSuggestions,
  getAllGigs,
  getGigById,
  createGig,
  updateGig,
  deleteGig,
  createCustomGig,
  getMyGigs,
} from "../controllers/gig.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyRole } from "../middlewares/roleCheck.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

// 1) Suggestions must be before any dynamic :gigId
router.get("/suggestions", getSuggestions);

// 2) List & create
router
  .route("/")
  .get(getAllGigs)       // GET /api/v1/gigs
  .post(
    verifyJWT,
    verifyRole("freelancer"),
    upload.fields([{ name: "images", maxCount: 5 }]),
    createGig
  );

// 3) Custom gigs
router.post("/custom", verifyJWT, createCustomGig);

router.get("/my-gigs", verifyJWT, getMyGigs);


// 4) Single gig operations
router
  .route("/:gigId")
  .get(getGigById)
  .patch(
    verifyJWT,
    verifyRole("freelancer"),
    upload.fields([{ name: "images", maxCount: 5 }]),
    updateGig
  )
  .delete(verifyJWT, verifyRole("freelancer"), deleteGig);


export default router;
