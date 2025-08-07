import Stripe from "stripe";
import { Order } from "../models/order.model.js";
import { User } from "../models/user.model.js";
import { Gig } from "../models/gig.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { createOrderService } from "../services/orderService.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const stripeWebhookHandler = asyncHandler(async (req, res) => {
  console.log("HEllo i am working fine ");
  const sig = req.headers["stripe-signature"];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  console.log("i am above session creteoin");

  if (event.type === "checkout.session.completed") {
    console.log("i am isnide session creteoin");

    const session = event.data.object;
    const gigId = session.metadata.gigId;
    const packageType = session.metadata.packageType || "Basic";
    const price = Number(session.amount_total) / 100;
    const buyerEmail = session.customer_email;
    const requirements = session.metadata?.requirements || "";
    console.log("requirements in webhook",requirements);

    const buyer = await User.findOne({ email: buyerEmail });
    const gig = await Gig.findById(gigId);

    if (!buyer || !gig) {
      console.error("Buyer or gig not found");
      return res.status(404).json({ error: "Buyer or gig not found" });
    }

    if (gig.freelancer.toString() === buyer._id.toString()) {
      console.error("User cannot order their own gig");
      return res.status(403).json({ error: "Cannot order own gig" });
    }
    console.log("i am above creating");
    if (buyer) {
      try {
        await createOrderService({
          buyerId: buyer._id,
          gigId,
          packageType,
          requirements, // now defined
          price,
        });
        console.log("✅ Order created via webhook");
      } catch (err) {
        console.error("❌ createOrderService threw:", err);
      }
    } else {
      console.error("❌ Buyer not found for webhook session:", session.id);
    }
  }

  res.status(200).json({ received: true });
});
