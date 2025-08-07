import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
    createReview,
    getMyReviews,
    getReviewsByGig, 
    updateReview,
    deleteReview
} from "../controllers/review.controller.js";
import {upload} from "../middlewares/multer.middleware.js"


const router = Router();

router.route("/gig/:gigId")
    .post(verifyJWT,upload.none(),createReview)
    .get(getReviewsByGig);

router.route("/me")
    .get(verifyJWT,getMyReviews);

router.route("/:reviewId")
    .patch(verifyJWT,upload.none(),updateReview)
    .delete(verifyJWT,deleteReview);

export default router;