// controllers/earning.controller.js
import {Order} from "../models/order.model.js";

export const getEarnings = async (req, res, next) => {
  try {
    const completedOrders = await Order.find({
      seller: req.user._id,
      status: "Completed",
    });

    const totalEarnings = completedOrders.reduce((sum, order) => sum + order.price, 0);

    res.status(200).json({
      success: true,
      totalEarnings,
      completedOrdersCount: completedOrders.length,
      orders: completedOrders,
    });
  } catch (error) {
    next(error);
  }
};
