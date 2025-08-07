import mongoose, { Schema } from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const gigSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: [
        "web-development",
        "graphic-design",
        "writing-translation",
        "digital-marketing",
        "video-animation",
        "music-audio",
        "programming-tech",
        "business",
        "lifestyle",
      ],
      required: true,
    },
    tags: [String], // keywords for search and filtering
    price: { type: Number, required: true, min: 0 },
    deliveryTime: { type: Number, required: true, min: 1 }, // in days

    // Optional tiered packages
    packages: [
      {
        name: { type: String, required: true }, // e.g. Basic, Standard, Premium
        price: { type: Number, required: true, min: 0 },
        features: [String], // features included in this package
        deliveryTime: { type: Number, required: true, min: 1 }, // in days
      },
    ],

    extras: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        description: String,
      },
    ],

    requirements: [
      {
        question: { type: String }, // what you need from client to start
      },
    ],

    images: [
      {
        url: String,
        publicId: String,
      },
    ], // URLs (e.g., Cloudinary)

    freelancer: { type: Schema.Types.ObjectId, ref: "User", required: true },

    // Order statistics
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    numberOfReviews: { type: Number, default: 0 },

    isCustom: { type: Boolean, default: false },
    customClient: { type: Schema.Types.ObjectId, ref: "User", default: null },

    // Metadata
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Plugin for pagination on aggregations
gigSchema.plugin(mongooseAggregatePaginate);

gigSchema.index({ title: "text", tags: "text" });


export const Gig = mongoose.model("Gig", gigSchema);
