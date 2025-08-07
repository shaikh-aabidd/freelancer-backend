  import mongoose, { Schema } from "mongoose";
  import bcrypt from "bcrypt";
  import jwt from "jsonwebtoken";

  const userSchema = new Schema({
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: { type: String, required: [true, "Email is required"], unique: true, index: true },
    password: { type: String, required: [true, "Password is required"] },
    
    role: {
      type: String,
      enum: ["client", "freelancer", "admin"],
      default: "client",
      index: true
    },

    // Common Fields
    phone: String,
    profileImage: { type: String }, // URL to profile picture
    location: String,
    about: { type: String, maxlength: 1000 },

    // Freelancer-specific fields
    skills: [{ type: String, trim: true }],
    hourlyRate: { type: Number },
    gigs: [{ type: Schema.Types.ObjectId, ref: "Gig" }],
    reviews: [{
      client: { type: Schema.Types.ObjectId, ref: "User" },
      rating: { type: Number, min: 1, max: 5 },
      comment: String,
      createdAt: { type: Date, default: Date.now }
    }],
    completedProjects: [{ type: Schema.Types.ObjectId, ref: "Order" }],

    // Client-specific fields
    postedJobs: [{ type: Schema.Types.ObjectId, ref: "Gig" }],
    hiredFreelancers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    orders: [{ type: Schema.Types.ObjectId, ref: "Order" }],

    // Authentication
    refreshToken: { type: String }
  }, { timestamps: true });

  // Hash password before saving
  userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
  });

  // Compare passwords
  userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
  };

  // Generate JWT Access Token
  userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
      {
        _id: this._id,
        email: this.email,
        name: this.name,
        role: this.role
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
    );
  };

  // Generate JWT Refresh Token
  userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
      { _id: this._id },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
    );
  };

  export const User = mongoose.model("User", userSchema);
