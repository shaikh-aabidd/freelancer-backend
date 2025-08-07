import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
import { Gig } from "../models/gig.model.js";

export const createCheckoutSession = async (req, res) => {
  const {
    gigId,
    packageId,
    selectedExtras = [],
    successUrl,
    cancelUrl,
    requirements = "",
  } = req.body;
  console.log("requirements in createCheckoutSession",requirements);
  const gig = await Gig.findById(gigId);
  const selectedPackage = gig.packages.find(
    (pkg) => pkg._id.toString() === packageId
  );
  if (!selectedPackage) {
    return res.status(400).json({ error: "Package not found" });
  }
  console.log("SelectedPakcage", selectedPackage);
  let totalAmount = selectedPackage.price;

  // Add extra charges
  const extras = gig.extras.filter((extra) =>
    selectedExtras.includes(extra._id.toString())
  );
  for (let extra of extras) {
    totalAmount += extra.price;
  }

  const session = await stripe.checkout.sessions.create({
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `${gig.title} - Package :${selectedPackage.name}`,
          },
          unit_amount: totalAmount * 100, // Stripe takes price in cents
        },
        quantity: 1,
      },
    ],
    metadata:{
      gigId,
      packageType:selectedPackage.name,
      requirements,
    },
    mode: "payment",
    success_url: successUrl,
    cancel_url: cancelUrl,
    customer_email: req.user.email,
    
  });

  res.status(200).json({ url: session.url });
};
