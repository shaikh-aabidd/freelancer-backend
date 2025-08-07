import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import validator from "validator";
import { uploadOnCloudinary,deleteFromCloudinary } from "../utils/cloudinary.js";
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "none",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const clearCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "none",
};

const generateTokens = async (userId) => {
  const user = await User.findById(userId);
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = "client", phone, location, about } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "Name, Email & Password are required");
  }
  if (!validator.isEmail(email)) {
    throw new ApiError(400, "Invalid email format");
  }
  if (phone && !validator.isMobilePhone(phone, "any")) {
    throw new ApiError(400, "Invalid phone number");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, "User already exists");
  }

  const allowedRoles = ["client", "freelancer", "admin"];
  if (!allowedRoles.includes(role)) {
    throw new ApiError(400, "Invalid role");
  }

  // Prepare payload
  const payload = { name, email, password, role, phone, location, about };

  // Handle profile image if provided
  if (req.file) {
    const result = await uploadOnCloudinary(req.file.path);
    payload.profileImage = result.url;
  }

  const user = await User.create(payload);
  const createdUser = await User.findById(user._id).select("-password -refreshToken");
  res.status(201).json(new ApiResponse(201, createdUser, "User registered successfully"));
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "Email and Password are required");
  }

  const user = await User.findOne({ email });
  if (!user || !(await user.isPasswordCorrect(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const { accessToken, refreshToken } = await generateTokens(user._id);
  const userData = await User.findById(user._id).select("-password -refreshToken");

  res
    .status(200)
    .cookie("accessToken", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 })
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(new ApiResponse(200, { user: userData }, "Login successful"));
});

const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user?._id, { $unset: { refreshToken: 1 } });
  res
    .status(200)
    .clearCookie("accessToken", clearCookieOptions)
    .clearCookie("refreshToken", clearCookieOptions)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!incomingToken) throw new ApiError(401, "Unauthorized request");

  const decoded = jwt.verify(incomingToken, process.env.REFRESH_TOKEN_SECRET);
  const user = await User.findById(decoded._id);

  if (!user || user.refreshToken !== incomingToken) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const { accessToken, refreshToken } = await generateTokens(user._id);

  res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(new ApiResponse(200, {}, "Access token refreshed"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select("-password -refreshToken")
    .populate("gigs")
    .populate("completedProjects")
    .populate("postedJobs");

  res.status(200).json(new ApiResponse(200, user, "User profile fetched"));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
  const { name, email, phone, location, about, skills, hourlyRate } = req.body;
  const updates = {};

  if (name)     updates.name = name;
  if (email) {
    if (!validator.isEmail(email)) {
      throw new ApiError(400, "Invalid email format");
    }
    updates.email = email;
  }
  if (phone) {
    if (!validator.isMobilePhone(phone, "any")) {
      throw new ApiError(400, "Invalid phone number");
    }
    updates.phone = phone;
  }
  if (location)   updates.location = location;
  if (about)      updates.about = about;
  if (skills) {
    // accept either comma-separated string or array
    updates.skills = Array.isArray(skills)
      ? skills
      : skills.split(",").map((s) => s.trim()).filter(Boolean);
  }
  if (hourlyRate !== undefined) {
    const rate = Number(hourlyRate);
    if (isNaN(rate) || rate < 0) {
      throw new ApiError(400, "Hourly rate must be a non-negative number");
    }
    updates.hourlyRate = rate;
  }

  // Handle profileImage upload (multer.single("profileImage") must run before this)
  if (req.file) {
    // 1. Remove the old profile image from Cloudinary, if any
    const currentUser = await User.findById(req.user._id).select("profileImage");
    if (currentUser.profileImage) {
      await deleteFromCloudinary(currentUser.profileImage);
    }

    // 2. Upload the new one
    const result = await uploadOnCloudinary(req.file.path);
    if (!result?.url) {
      throw new ApiError(500, "Failed to upload profile image");
    }
    updates.profileImage = result.url;
  }

  // Persist updates
  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true, runValidators: true }
  )
    .select("-password -refreshToken");

  return res
    .status(200)
    .json(new ApiResponse(200, updatedUser, "Account updated successfully"));
});

const deleteUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!userId) throw new ApiError(400, "User ID is required");

  const deletedUser = await User.findByIdAndDelete(userId);
  if (!deletedUser) throw new ApiError(404, "User not found");

  res.status(200).json(new ApiResponse(200, {}, "User deleted successfully"));
});

const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find({}).select("-password -refreshToken");
  res.status(200).json(new ApiResponse(200, users, "Users fetched successfully"));
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  const allowedRoles = ["admin", "client", "freelancer"];
  if (!allowedRoles.includes(role)) {
    throw new ApiError(400, "Invalid role");
  }

  const updatedUser = await User.findByIdAndUpdate(userId, { role }, { new: true })
    .select("-password -refreshToken");

  if (!updatedUser) throw new ApiError(404, "User not found");

  res.status(200).json(new ApiResponse(200, updatedUser, "User role updated successfully"));
});

const changeCurrentPassword = asyncHandler(async(req,res)=>{
    const {oldPassword,newPassword} = req.body;

    const user = await User.findById(req.user?._id);

    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    if(!isPasswordCorrect) throw new ApiError(400,"Invalid Old Password");

    user.password = newPassword;
    await user.save({validateBeforeSave:false});

    return res.status(200).json(
        new ApiResponse(200,{},"Password changed successfully")
    )

})

export {
  registerUser,
  login,
  logout,
  refreshAccessToken,
  getCurrentUser,
  updateAccountDetails,
  deleteUser,
  getAllUsers,
  updateUserRole,
  changeCurrentPassword,
};
