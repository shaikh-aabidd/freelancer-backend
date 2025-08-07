// models/message.model.js
import mongoose, { Schema } from "mongoose";

const messageSchema = new Schema({
  sender:   { type: Schema.Types.ObjectId, ref: "User", required: true },
  receiver: { type: Schema.Types.ObjectId, ref: "User", required: true },
  order:      { type: Schema.Types.ObjectId, ref: "Order" },       // optional: associate with a gig/order
  content:  { type: String, required: true },
  timestamp:{ type: Date, default: Date.now },
}, { timestamps: false });

export const Message = mongoose.model("Message", messageSchema);
