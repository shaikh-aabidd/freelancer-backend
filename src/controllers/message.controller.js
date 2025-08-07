// controllers/message.controller.js
import {asyncHandler} from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Message } from "../models/message.model.js";

export const sendMessage = asyncHandler(async (req, res) => {
  const { receiverId, content, orderId } = req.body;
  if (!receiverId || !content) throw new ApiError(400, "Receiver and content required");
   const payload = {
    sender:   req.user._id,
    receiver: receiverId,
    content,
  };
  if (orderId) {
    payload.order = orderId;    // only include if truthy
  }
  const msg = await Message.create(payload);

  return res.status(201).json(new ApiResponse(201, msg, "Message sent"));
});

export const getConversation = asyncHandler(async (req, res) => {
  const { userId } = req.params; 
  // fetch all messages between req.user and userId
  const msgs = await Message.find({
    $or: [
      { sender: req.user._id,   receiver: userId },
      { sender: userId,         receiver: req.user._id }
    ]
  }).sort("timestamp")
   .populate("order", "gig title price");

  return res.status(200).json(new ApiResponse(200, msgs, "Conversation fetched"));
});
