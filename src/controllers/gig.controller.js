import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Gig } from "../models/gig.model.js";
import {
  deleteFromCloudinary,
  uploadOnCloudinary,
} from "../utils/cloudinary.js";
import mongoose from "mongoose";

// Create New Gig (Freelancer Only)
const createGig = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    price,
    category,
    deliveryTime,
    tags,
    packages,
    extras,
    requirements,
  } = req.body;

  console.log("create gig ", req.body);

  // Validate required fields
  if (
    !title ||
    typeof title !== "string" ||
    title.trim() === "" ||
    price == null ||
    !category ||
    (typeof category === "string" && category.trim() === "") ||
    deliveryTime == null
  ) {
    throw new ApiError(
      400,
      "Title, Price, Delivery Time and Category are required"
    );
  }

  // Check gig already exists
  const gigExist = await Gig.exists({ title });
  if (gigExist)
    throw new ApiError(400, "Gig with the same title already exists");

  const safeParse = (field, name) => {
    if (!field) return [];
    if (typeof field === "string") {
      try {
        return JSON.parse(field);
      } catch {
        throw new ApiError(400, `Invalid JSON in ${name} field`);
      }
    }
    return field; // already an array
  };

  const parsedTags         = safeParse(tags, "tags");
  const parsedPackages     = safeParse(packages, "packages");
  const parsedExtras       = safeParse(extras, "extras");
  const parsedRequirements = safeParse(requirements, "requirements");

  // Handle images…
  const images = [];
  if (req.files?.images) {
  for (const file of req.files.images) {
    const result = await uploadOnCloudinary(file.path);

    if (result?.url && result?.public_id) {
      images.push({
        url: result.url,
        publicId: result.public_id,
      });
    }
  }
}

  console.log("Images",images)

  const gig = await Gig.create({
    title,
    description: description || "",
    price,
    category,
    deliveryTime,
    tags: parsedTags,
    packages: parsedPackages,
    extras: parsedExtras,
    requirements: parsedRequirements,
    images,
    freelancer: req.user._id
  });

  return res
    .status(201)
    .json(new ApiResponse(201, gig, "Gig created successfully"));
});

const createCustomGig = asyncHandler(async (req, res) => {
  const { title, description, category, tags, price, deliveryTime, packages, extras, requirements, images } = req.body;

  const freelancerId = req.user._id; // assuming freelancer is logged in
  const customClientId = req.body.customClientId; // client who requested the gig

  if (!customClientId) {
    return res.status(400).json({ message: "Custom client ID is required" });
  }

  const newCustomGig = await Gig.create({
    title,
    description,
    category,
    tags,
    price,
    deliveryTime,
    packages,
    extras,
    requirements,
    images,
    freelancer: freelancerId,
    isCustom: true,
    customClient: customClientId
  });

  res.status(201).json({
    message: "Custom gig created successfully",
    gig: newCustomGig
  });
});

// Get All Gigs
const getAllGigs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, category, tags } = req.query;
  const filter = {};

  if (category) {
    filter.category = category;
  }

  if (tags) {
    if (Array.isArray(tags)) {
      filter.tags = { $in: tags };
    } else if (typeof tags === 'string') {
      const parts = tags.split(',').map(s => s.trim()).filter(Boolean);
      filter.tags = parts.length > 1 ? { $in: parts } : parts[0];
    }
  }

  const options = {
    page: parseInt(page, 10),
    limit: parseInt(limit, 10),
    sort: { createdAt: -1 },
  };

  const gigs = await Gig.aggregatePaginate(
    Gig.aggregate([
      { $match: filter },
      { $project: { __v: 0 } }
    ]),
    options
  );

  return res
    .status(200)
    .json(new ApiResponse(200, gigs, "Gigs fetched successfully"));
});

const getMyGigs = async (req, res, next) => {
  try {
    const gigs = await Gig.find({ freelancer: req.user._id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: gigs,
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Gig by ID
const getGigById = asyncHandler(async (req, res) => {
  const { gigId } = req.params;

  if (!gigId) {
    throw new ApiError(400, "Gig ID is required");
  }

  const gig = await Gig.findById(gigId)
    .select("-__v")
    .populate({
      path: "freelancer",
      select: "name email profileImage rating"
    });

  if (!gig) {
    throw new ApiError(404, "Gig not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, gig, "Gig fetched successfully"));
});


// Update Gig (Freelancer Only)
const updateGig = asyncHandler(async (req, res) => {
  const { gigId } = req.params;
  const updatedData = req.body;

  if (!gigId) {
    throw new ApiError(400, "Gig ID is required");
  }

  console.log("Updated Data", updatedData);

  // Handle image updates
  if (req.files && req.files.images) {
    const images = [];
    for (const file of req.files.images) {
      const result = await uploadOnCloudinary(file.path);
      images.push(result.url);
    }
    updatedData.images = images;
  }

  const updatedGig = await Gig.findByIdAndUpdate(
    gigId,
    { $set: updatedData },
    { new: true, runValidators: true }
  ).select("-__v");

  if (!updatedGig) {
    throw new ApiError(404, "Gig not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, updatedGig, "Gig updated successfully"));
});

// Delete Gig (Freelancer Only)
const deleteGig = asyncHandler(async (req, res) => {
  const { gigId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(gigId)) {
    throw new ApiError(400, "Invalid Gig ID");
  }

  const gig = await Gig.findById(gigId);
  if (!gig) {
    throw new ApiError(404, "Gig not found");
  }

  // Delete from DB
  await Gig.findByIdAndDelete(gigId);

  // Delete images in parallel
  if (Array.isArray(gig.images) && gig.images.length) {
    await Promise.all(
      gig.images.map(img => deleteFromCloudinary(img.publicId))
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Gig deleted successfully"));
});

// controllers/gig.controller.js
const getSuggestions = asyncHandler(async (req, res) => {
  const { query } = req.query;
  if (!query || !query.trim()) {
    throw new ApiError(400, "Query parameter is required");
  }

  const regex = new RegExp(query, "i");

  // Get distinct tags that match the regex
  let tags = await Gig.distinct("tags", { tags: regex });
  // Filter & limit to 10 suggestions
  tags = tags.filter((tag) => regex.test(tag)).slice(0, 10);

  return res
    .status(200)
    .json(new ApiResponse(200, tags, "Tag suggestions fetched"));
});


export {
  createGig,
  createCustomGig,
  getAllGigs,
  getGigById,
  updateGig,
  deleteGig,
  getSuggestions,
  getMyGigs
};
