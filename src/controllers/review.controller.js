import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Review } from "../models/review.model.js";
import { Gig } from "../models/gig.model.js"; // Gigs not physical products
import { Order } from "../models/order.model.js";
import mongoose from "mongoose";

// Helper to update gig ratings
const calculateGigRatings = async (gigId) => {
  const result = await Review.aggregate([
    {
      $match: { gig: new mongoose.Types.ObjectId(gigId) }
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: "$rating" },
        numberOfReviews: { $sum: 1 }
      }
    }
  ]);

  const updateData = {
    averageRating: result[0]?.averageRating || 0,
    numberOfReviews: result[0]?.numberOfReviews || 0
  };

  await Gig.findByIdAndUpdate(gigId, updateData);
};

// ✅ Create Review
const createReview = asyncHandler(async (req, res) => {
  const { gigId } = req.params;
  const { rating, comment } = req.body;

  const gigObjectId = new mongoose.Types.ObjectId(gigId);

  const existingReview = await Review.findOne({
    user: req.user._id,
    gig: gigObjectId
  });

  if (existingReview) {
    throw new ApiError(400, "You have already reviewed this gig");
  }
  console.log("gig ID ",gigObjectId)
  console.log("user ID ",req.user._id)

  const completedOrder = await Order.findOne({
    buyer: req.user._id,
    gig: gigObjectId,
    status: "Completed"
  }).select("_id");


  if (!completedOrder) {
    throw new ApiError(400, "You can only review gigs you've ordered and received");
  }

  const review = await Review.create({
    user: req.user._id,
    gig: gigObjectId,
    rating,
    comment
  });

  await calculateGigRatings(gigId);

  return res
    .status(201)
    .json(new ApiResponse(201, review, "Review created successfully"));
});

// ✅ Get All Reviews by Current User
const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate("gig", "title images");

  return res
    .status(200)
    .json(new ApiResponse(200, reviews, "Your reviews retrieved successfully"));
});

// ✅ Get All Reviews for a Gig
const getReviewsByGig = asyncHandler(async (req, res) => {
  const { gigId } = req.params;

  const reviews = await Review.find({ gig: gigId })
    .populate("user", "name email");

  return res
    .status(200)
    .json(new ApiResponse(200, reviews, "Gig reviews retrieved"));
});

// ✅ Update Review
const updateReview = asyncHandler(async (req, res) => {
  const { reviewId } = req.params;
  const { rating, comment } = req.body;

  const review = await Review.findOneAndUpdate(
    { _id: reviewId, user: req.user._id },
    { rating, comment },
    { new: true, runValidators: true }
  );

  if (!review) {
    throw new ApiError(404, "Review not found");
  }

  await calculateGigRatings(review.gig);

  return res
    .status(200)
    .json(new ApiResponse(200, review, "Review updated successfully"));
});

// ✅ Delete Review
const deleteReview = asyncHandler(async (req, res) => {
  const { reviewId } = req.params;

  const review = await Review.findOneAndDelete({
    _id: reviewId,
    user: req.user._id
  });

  if (!review) {
    throw new ApiError(404, "Review not found");
  }

  await calculateGigRatings(review.gig);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Review deleted successfully"));
});

export {
  createReview,
  getMyReviews,
  getReviewsByGig,
  updateReview,
  deleteReview
};
