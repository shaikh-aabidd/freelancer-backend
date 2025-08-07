// models/review.model.js
import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema({
  rating:    { type: Number, required: true, min: 1, max: 5 },
  comment:   { type: String, required: true },
  user:      { type: Schema.Types.ObjectId, ref: "User", required: true },
  gig:       { type: Schema.Types.ObjectId, ref: "Gig",  required: true },
  createdAt: { type: Date, default: Date.now },
}, {
  // So .toJSON() / .toObject() include virtuals if you add any
  toJSON:   { virtuals: true },
  toObject: { virtuals: true },
});

export const Review = mongoose.model("Review", reviewSchema);
