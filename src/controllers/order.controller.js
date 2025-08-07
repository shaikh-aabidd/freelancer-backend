// controllers/order.controller.js
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Order } from "../models/order.model.js";
import { Gig } from "../models/gig.model.js";
import { User } from "../models/user.model.js";
import { createOrderService } from "../services/orderService.js";

//
// Create New Order
//
const createOrder = asyncHandler(async (req, res) => {
  const { gigId, packageType, requirements, price: clientPrice } = req.body;

  const order = await createOrderService({
    buyerId:      req.user._id,
    gigId,
    packageType,
    requirements,
    price:        clientPrice != null ? Number(clientPrice) : undefined
  });

  res
    .status(201)
    .json(new ApiResponse(201, order, "Order created successfully"));
});

//
// Get All Orders (with filters & pagination)
//
const getAllOrders = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    status,
    buyer: buyerQuery,
    seller: sellerQuery
  } = req.query;

  const filter = {};
  if (status)       filter.status = status;
  if (buyerQuery)   filter.buyer   = buyerQuery;
  if (sellerQuery)  filter.seller  = sellerQuery;

  // non-admins only see their own buys or sells
  if (req.user.role !== "admin") {
    filter.$or = [
      { buyer:  req.user._id },
      { seller: req.user._id }
    ];
  }

  const agg = Order.aggregate([{ $match: filter }]);
  const {
    docs,
    totalDocs,
    limit: lim,
    page: pg,
    totalPages
  } = await Order.aggregatePaginate(agg, {
    page:  parseInt(page),
    limit: parseInt(limit),
    sort: { createdAt: -1 }
  });

  // populate refs
  await Order.populate(docs, [
    { path: "buyer",  select: "name email" },
    { path: "seller", select: "name email" },
    { path: "gig",    select: "title price images" }
  ]);

  return res
    .status(200)
    .json(new ApiResponse(
      200,
      { docs, totalDocs, limit: lim, page: pg, totalPages },
      "Orders fetched successfully"
    ));
});

//
// Get Single Order by ID
//
const getOrderById = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findById(orderId)
    .select("-__v")
    .populate("buyer",  "name email")
    .populate("seller", "name email")
    .populate("gig",    "title price images");

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  // authorize: admins or involved buyer/seller
  const uid = req.user._id.toString();
  if (
    req.user.role !== "admin" &&
    order.buyer._id.toString() !== uid &&
    order.seller._id.toString() !== uid
  ) {
    throw new ApiError(403, "Unauthorized access to order");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, order, "Order fetched successfully"));
});

//
// Update Order Status
//
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { status }  = req.body;

  if (!status) {
    throw new ApiError(400, "Status is required");
  }

  const valid = ["Pending", "In Progress", "Completed", "Cancelled"];
  if (!valid.includes(status)) {
    throw new ApiError(400, "Invalid order status");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  // only seller (freelancer) or admin can update status
  if (
    req.user.role !== "admin" &&
    order.seller.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, "Only the freelancer or an admin can update this order");
  }

  order.status = status;
  await order.save();

  const populated = await order
    .populate("buyer",  "name email")
    .populate("seller", "name email")
    .populate("gig",    "title price images");

  return res
    .status(200)
    .json(new ApiResponse(200, populated, "Order status updated successfully"));
});

//
// Delete Order (Admin only)
//
const deleteOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  if (req.user.role !== "admin") {
    throw new ApiError(403, "Only admins may delete orders");
  }

  const order = await Order.findByIdAndDelete(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Order deleted successfully"));
});

export {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
};
