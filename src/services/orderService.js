// services/orderService.js
import { Gig } from "../models/gig.model.js";
import { User } from "../models/user.model.js";
import { Order } from "../models/order.model.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Creates an order in your DB.
 * @param {Object} params
 * @param {string} params.buyerId   – Mongo _id of the buyer
 * @param {string} params.gigId
 * @param {string} params.packageType
 * @param {string} params.requirements
 * @param {number} params.price     – final price (in dollars)
 */
export async function createOrderService({
  buyerId,
  gigId,
  packageType,
  requirements = "",
  price
}) {
  // 1) Load gig & its freelancer
  const gig = await Gig.findById(gigId).select("freelancer");
  if (!gig) throw new ApiError(404, "Gig not found");

  // 2) Ensure buyer exists
  const buyer = await User.findById(buyerId);
  if (!buyer) throw new ApiError(404, "Buyer not found");

  // 3) Prevent self‐orders
  if (gig.freelancer.toString() === buyerId.toString()) {
    throw new ApiError(403, "You cannot order your own gig");
  }

  console.log("requirements in createOrderService",requirements);

  // 4) Build & save the order
  const order = await Order.create({
    buyer:       buyerId,
    seller:      gig.freelancer,
    gig:         gigId,
    packageType,
    requirements: requirements.trim(),
    price,
    status:"Pending"
  });

  return order;
}
